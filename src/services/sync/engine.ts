import { create } from 'zustand'

import { emptyData, normalizeData, selectData, useFinanceStore } from '@/store'
import { type FinanceData } from '@/types/models'

import { diffData, hasContent, isEmpty, mergeGuestData, sameData } from './diff'
import { applyOps, fetchRemote, SyncError } from './remote'

/*
 * Sincronización con Supabase.
 *
 * La app sigue trabajando con su almacén local (rápido y usable sin conexión) y este
 * módulo lo mantiene igual que la cuenta:
 *  - Guarda una "foto" de lo último que confirmó el servidor. Cada cambio local se
 *    compara con esa foto y solo se envía la diferencia.
 *  - Si no hay conexión, los cambios se quedan pendientes y se reintentan solos.
 *  - Al volver a la pestaña, descarga lo que se haya hecho desde otro dispositivo.
 */

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error'

interface SyncState {
  /** Ya hay datos de esta cuenta para mostrar. */
  ready: boolean
  status: SyncStatus
  /** Primera carga sin datos guardados y sin poder conectar. */
  failed: boolean
  lastSyncedAt: number | null
}

export const useSyncStore = create<SyncState>(() => ({
  ready: false,
  status: 'idle',
  failed: false,
  lastSyncedAt: null,
}))

const META_KEY = 'pfm-sync'

interface Meta {
  ownerId: string | null
  snapshot: FinanceData | null
}

function readMeta(): Meta {
  try {
    const raw = localStorage.getItem(META_KEY)
    if (raw) {
      const meta = JSON.parse(raw) as Meta
      // La foto puede venir de una versión anterior sin alguna colección.
      return { ...meta, snapshot: meta.snapshot ? normalizeData(meta.snapshot) : null }
    }
  } catch {
    // Datos corruptos: se ignoran y se vuelve a descargar todo.
  }
  return { ownerId: null, snapshot: null }
}

function writeMeta(meta: Meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta))
  } catch {
    // Sin espacio o almacenamiento bloqueado: la próxima carga descargará todo.
  }
}

const RETRY_MS = { network: 8_000, error: 60_000 }
const DEBOUNCE_MS = 500

let userId: string | null = null
let snapshot: FinanceData | null = null
let unsubscribe: (() => void) | null = null
let debounceTimer: ReturnType<typeof setTimeout> | undefined
let retryTimer: ReturnType<typeof setTimeout> | undefined
let running: Promise<void> | null = null
let again = false

/** ¿Sigue siendo esta la cuenta activa? (pudo cerrarse sesión mientras se esperaba la red) */
const isActive = (id: string) => id === userId
// Lectores del estado del módulo: puede cambiar mientras se espera a la red.
const session = () => ({ owner: userId, base: snapshot })
const pushAgain = () => again

const setStatus = (status: SyncStatus) => {
  useSyncStore.setState(status === 'idle' ? { status, lastSyncedAt: Date.now() } : { status })
}

function saveSnapshot(next: FinanceData) {
  snapshot = next
  writeMeta({ ownerId: userId, snapshot: next })
}

function replaceLocal(data: FinanceData) {
  useFinanceStore.getState().replaceAll(data)
}

function scheduleRetry(error: unknown) {
  clearTimeout(retryTimer)
  const network = !(error instanceof SyncError) || error.isNetwork
  setStatus(network ? 'offline' : 'error')
  if (!network) console.error('[sync]', error)
  retryTimer = setTimeout(() => void push(), network ? RETRY_MS.network : RETRY_MS.error)
}

/** Envía los cambios pendientes. Nunca hay dos envíos a la vez. */
async function push(): Promise<void> {
  if (!userId || !snapshot) return
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      const { owner, base } = session()
      if (!owner || !base) return
      const current = selectData(useFinanceStore.getState())
      const ops = diffData(base, current)
      if (isEmpty(ops)) {
        setStatus('idle')
        continue
      }
      setStatus('syncing')
      try {
        await applyOps(ops, current, owner)
        if (!isActive(owner)) return
        saveSnapshot(current)
        setStatus('idle')
      } catch (error) {
        if (error instanceof SyncError && error.isConflict) {
          // Otro dispositivo borró algo de lo que dependía este cambio: manda la cuenta.
          await pull({ force: true })
          return
        }
        scheduleRetry(error)
        return
      }
    } while (pushAgain())
  })().finally(() => {
    running = null
  })
  return running
}

/** Descarga los cambios hechos desde otros dispositivos. */
async function pull({ force = false } = {}) {
  if (!userId) return
  const owner = userId
  if (!force && snapshot) {
    const pending = diffData(snapshot, selectData(useFinanceStore.getState()))
    if (!isEmpty(pending)) {
      await push()
      return
    }
  }
  try {
    const remote = await fetchRemote(owner)
    if (!isActive(owner)) return
    saveSnapshot(remote)
    if (!sameData(remote, selectData(useFinanceStore.getState()))) replaceLocal(remote)
    setStatus('idle')
  } catch (error) {
    scheduleRetry(error)
  }
}

function onStoreChange() {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => void push(), DEBOUNCE_MS)
}

function onFocus() {
  if (document.visibilityState === 'visible') void pull()
}

function onOnline() {
  void push().then(() => pull())
}

/** Empieza a sincronizar la cuenta `id`. Se llama al iniciar sesión (o al abrir la app). */
export async function startSync(id: string) {
  stopSync()
  userId = id
  useSyncStore.setState({ ready: false, failed: false, status: 'syncing' })

  const meta = readMeta()
  const local = selectData(useFinanceStore.getState())
  const cached = meta.ownerId === id && meta.snapshot !== null

  if (cached) {
    // Ya teníamos esta cuenta en el dispositivo: se muestra al instante y se pone al día.
    snapshot = meta.snapshot
    useSyncStore.setState({ ready: true })
  } else if (meta.ownerId && meta.ownerId !== id) {
    // Datos de otra cuenta: nunca se mezclan.
    replaceLocal({ ...emptyData, settings: local.settings })
  }

  unsubscribe = useFinanceStore.subscribe(onStoreChange)
  window.addEventListener('focus', onFocus)
  document.addEventListener('visibilitychange', onFocus)
  window.addEventListener('online', onOnline)

  if (cached) {
    await push()
    await pull()
    return
  }

  try {
    const remote = await fetchRemote(id)
    if (!isActive(id)) return
    const guest = meta.ownerId === null && hasContent(local)
    if (guest) {
      // Lo que se apuntó en este navegador antes de tener cuenta se sube a la cuenta.
      const merged = mergeGuestData(remote, local)
      saveSnapshot(remote)
      replaceLocal(merged)
      useSyncStore.setState({ ready: true })
      await push()
    } else {
      saveSnapshot(remote)
      replaceLocal(remote)
      useSyncStore.setState({ ready: true })
      setStatus('idle')
    }
  } catch (error) {
    if (!isActive(id)) return
    useSyncStore.setState({ failed: true })
    setStatus(error instanceof SyncError && !error.isNetwork ? 'error' : 'offline')
  }
}

/** Deja de sincronizar (sin borrar nada). */
export function stopSync() {
  unsubscribe?.()
  unsubscribe = null
  clearTimeout(debounceTimer)
  clearTimeout(retryTimer)
  window.removeEventListener('focus', onFocus)
  document.removeEventListener('visibilitychange', onFocus)
  window.removeEventListener('online', onOnline)
  userId = null
  snapshot = null
}

/** ¿Hay cambios que aún no han llegado a la cuenta? */
export function hasPendingChanges() {
  if (!snapshot) return false
  return !isEmpty(diffData(snapshot, selectData(useFinanceStore.getState())))
}

/** Intenta enviar lo pendiente ya mismo (antes de cerrar sesión, por ejemplo). */
export async function flush() {
  clearTimeout(debounceTimer)
  await push()
  return !hasPendingChanges()
}

/** Al cerrar sesión: se borran del dispositivo los datos de la cuenta. */
export function clearLocalAccountData() {
  const { settings } = useFinanceStore.getState()
  stopSync()
  replaceLocal({ ...emptyData, settings })
  writeMeta({ ownerId: null, snapshot: null })
  useSyncStore.setState({ ready: false, status: 'idle', failed: false, lastSyncedAt: null })
}

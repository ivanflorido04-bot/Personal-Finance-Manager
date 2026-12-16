import { Cloud, Download, LogOut, Mail, Moon, Palette, Trash2, Upload, User } from 'lucide-react'
import { useRef, useState } from 'react'

import { PageHeader } from '@/components/layout'
import {
  ConfirmSheet,
  IconTile,
  ListGroup,
  ListRow,
  SegmentedControl,
  Stagger,
  StaggerItem,
} from '@/components/ui'
import { signOut, useAuthStore } from '@/features/auth'
import { ProfileSheet } from '@/features/settings'
import { useSyncStore, type SyncStatus } from '@/services/sync'
import { exportBackup, parseBackup } from '@/services/backup'
import { selectData, useFinanceStore } from '@/store'
import { type FinanceData, type ThemePreference } from '@/types/models'

const syncLabels: Record<SyncStatus, { text: string; className: string }> = {
  idle: { text: 'Al día', className: 'text-green' },
  syncing: { text: 'Guardando…', className: 'text-label-2' },
  offline: { text: 'Sin conexión, se guardará al volver', className: 'text-orange' },
  error: { text: 'No se ha podido guardar, reintentando', className: 'text-red' },
}

function GroupTitle({ children }: { children: string }) {
  return <h2 className="mb-2 px-1 overline">{children}</h2>
}

export function SettingsPage() {
  const profile = useFinanceStore((s) => s.profile)
  const theme = useFinanceStore((s) => s.settings.theme)
  const setTheme = useFinanceStore((s) => s.setTheme)
  const replaceAll = useFinanceStore((s) => s.replaceAll)
  const resetAll = useFinanceStore((s) => s.resetAll)
  const fileInput = useRef<HTMLInputElement>(null)

  const [editingName, setEditingName] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [pendingImport, setPendingImport] = useState<FinanceData | null>(null)
  const email = useAuthStore((s) => s.user?.email)
  const syncStatus = useSyncStore((s) => s.status)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const [message, setMessage] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    const result = await parseBackup(file)
    if (result.ok) setPendingImport(result.data)
    else setMessage({ tone: 'error', text: result.error })
    if (fileInput.current) fileInput.current.value = ''
  }

  return (
    <Stagger className="mx-auto max-w-2xl">
      <StaggerItem>
        <PageHeader title="Ajustes" />
      </StaggerItem>

      <div className="space-y-9">
        <StaggerItem as="section">
          <GroupTitle>Perfil</GroupTitle>
          <ListGroup>
            <ListRow
              leading={<IconTile icon={User} color="gray" size="sm" solid />}
              title="Nombre"
              trailing={<span className="text-label-2">{profile?.name}</span>}
              chevron
              onClick={() => {
                setEditingName(true)
              }}
            />
          </ListGroup>
        </StaggerItem>

        <StaggerItem as="section">
          <GroupTitle>Cuenta</GroupTitle>
          <ListGroup>
            <ListRow
              leading={<IconTile icon={Mail} color="accent" size="sm" solid />}
              title="Email"
              trailing={<span className="text-label-2">{email}</span>}
            />
            <ListRow
              leading={<IconTile icon={Cloud} color="teal" size="sm" solid />}
              title="Sincronización"
              trailing={
                <span className={syncLabels[syncStatus].className}>
                  {syncLabels[syncStatus].text}
                </span>
              }
            />
            <ListRow
              leading={<IconTile icon={LogOut} color="gray" size="sm" solid />}
              title="Cerrar sesión"
              onClick={() =>
                void signOut().then((done) => {
                  if (!done) setConfirmSignOut(true)
                })
              }
            />
          </ListGroup>
          <p className="mt-2.5 px-1 text-footnote text-pretty text-label-2">
            Tus datos se guardan en tu cuenta y se sincronizan entre todos los dispositivos en los
            que inicies sesión.
          </p>
        </StaggerItem>

        <StaggerItem as="section">
          <GroupTitle>Apariencia</GroupTitle>
          <ListGroup>
            <ListRow
              leading={
                <IconTile icon={theme === 'dark' ? Moon : Palette} color="indigo" size="sm" solid />
              }
              title="Tema"
              trailing={
                <SegmentedControl<ThemePreference>
                  label="Tema"
                  value={theme}
                  onChange={setTheme}
                  options={[
                    { value: 'system', label: 'Auto' },
                    { value: 'light', label: 'Claro' },
                    { value: 'dark', label: 'Oscuro' },
                  ]}
                  className="w-44 sm:w-56"
                />
              }
            />
          </ListGroup>
        </StaggerItem>

        <StaggerItem as="section">
          <GroupTitle>Tus datos</GroupTitle>
          <ListGroup>
            <ListRow
              leading={<IconTile icon={Download} color="accent" size="sm" solid />}
              title="Exportar copia de seguridad"
              chevron
              onClick={() => {
                exportBackup(selectData(useFinanceStore.getState()))
                setMessage({ tone: 'ok', text: 'Copia descargada. Guárdala en un lugar seguro.' })
              }}
            />
            <ListRow
              leading={<IconTile icon={Upload} color="green" size="sm" solid />}
              title="Importar copia de seguridad"
              chevron
              onClick={() => fileInput.current?.click()}
            />
            <ListRow
              leading={<IconTile icon={Trash2} color="red" size="sm" solid />}
              title="Borrar todos los datos"
              destructive
              onClick={() => {
                setConfirmReset(true)
              }}
            />
          </ListGroup>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-hidden
            tabIndex={-1}
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          {message && (
            <p
              role="status"
              className={`mt-2.5 animate-[fade-up_240ms_var(--ease-ios)] px-1 text-footnote ${message.tone === 'error' ? 'text-red' : 'text-green'}`}
            >
              {message.text}
            </p>
          )}
          <p className="mt-2.5 px-1 text-footnote text-pretty text-label-2">
            La copia de seguridad es un archivo con todos tus datos, por si quieres guardarlos
            aparte.
          </p>
        </StaggerItem>
      </div>

      <ProfileSheet open={editingName} onOpenChange={setEditingName} />
      <ConfirmSheet
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="¿Borrar todos los datos?"
        description="Se eliminarán tus movimientos, objetivos y planes de tu cuenta, en todos tus dispositivos. No se puede deshacer."
        confirmLabel="Borrar todo"
        onConfirm={resetAll}
      />
      <ConfirmSheet
        open={confirmSignOut}
        onOpenChange={setConfirmSignOut}
        title="Hay cambios sin guardar"
        description="No hay conexión y algunos cambios aún no han llegado a tu cuenta. Si cierras sesión ahora, se perderán."
        confirmLabel="Cerrar sesión igualmente"
        onConfirm={() => void signOut({ force: true })}
      />
      <ConfirmSheet
        open={pendingImport !== null}
        onOpenChange={(open) => {
          if (!open) setPendingImport(null)
        }}
        title="¿Reemplazar tus datos?"
        description="Los datos actuales se sustituirán por los de la copia."
        confirmLabel="Importar copia"
        onConfirm={() => {
          if (pendingImport) replaceAll(pendingImport)
          setMessage({ tone: 'ok', text: 'Copia importada correctamente.' })
        }}
      />
    </Stagger>
  )
}

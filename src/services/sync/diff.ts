import { type FinanceData } from '@/types/models'

type Collection =
  | 'goals'
  | 'recurring'
  | 'transactions'
  | 'contributions'
  | 'planned'
  | 'investments'
  | 'operations'
  | 'prices'
  | 'plans'

/**
 * Colecciones en el orden en que se crean: primero aquello de lo que dependen otras
 * (objetivos y gastos recurrentes), después lo demás.
 */
export const COLLECTIONS: readonly Collection[] = [
  'goals',
  'recurring',
  'transactions',
  'contributions',
  'planned',
  'investments',
  'operations',
  'prices',
  'plans',
]

export interface SyncOps {
  upserts: { [K in Collection]: FinanceData[K] }
  deletes: Record<Collection, string[]>
  /** El perfil o el tema han cambiado (o se ha creado el perfil). */
  profileChanged: boolean
  /** El perfil se ha borrado (al borrar todos los datos). */
  profileDeleted: boolean
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

/**
 * Qué hay que enviar a Supabase para pasar de `before` (lo último que confirmó el
 * servidor) a `after` (lo que hay ahora en la app).
 */
export function diffData(before: FinanceData, after: FinanceData): SyncOps {
  const ops: SyncOps = {
    upserts: {
      goals: [],
      recurring: [],
      transactions: [],
      contributions: [],
      planned: [],
      investments: [],
      operations: [],
      prices: [],
      plans: [],
    },
    deletes: {
      goals: [],
      recurring: [],
      transactions: [],
      contributions: [],
      planned: [],
      investments: [],
      operations: [],
      prices: [],
      plans: [],
    },
    profileChanged: false,
    profileDeleted: false,
  }

  for (const key of COLLECTIONS) {
    const previous = new Map<string, unknown>(before[key].map((item) => [item.id, item]))
    const current = new Set<string>()
    for (const item of after[key]) {
      current.add(item.id)
      if (!same(previous.get(item.id), item)) (ops.upserts[key] as unknown[]).push(item)
    }
    for (const id of previous.keys()) if (!current.has(id)) ops.deletes[key].push(id)
  }

  if (after.profile) {
    ops.profileChanged =
      !same(before.profile, after.profile) || before.settings.theme !== after.settings.theme
  } else if (before.profile) {
    ops.profileDeleted = true
  }

  return ops
}

export function isEmpty(ops: SyncOps) {
  return (
    !ops.profileChanged &&
    !ops.profileDeleted &&
    COLLECTIONS.every((key) => ops.upserts[key].length === 0 && ops.deletes[key].length === 0)
  )
}

export function hasContent(data: FinanceData) {
  return data.profile !== null || COLLECTIONS.some((key) => data[key].length > 0)
}

/**
 * Une los datos que había en el navegador antes de tener cuenta con los de la cuenta.
 * Lo de la cuenta manda si un mismo elemento existe en los dos sitios.
 */
export function mergeGuestData(remote: FinanceData, local: FinanceData): FinanceData {
  const merge = <T extends { id: string }>(a: T[], b: T[]) => {
    const ids = new Set(a.map((item) => item.id))
    return [...a, ...b.filter((item) => !ids.has(item.id))]
  }
  return {
    profile: remote.profile ?? local.profile,
    settings: remote.profile ? remote.settings : local.settings,
    goals: merge(remote.goals, local.goals),
    transactions: merge(remote.transactions, local.transactions),
    contributions: merge(remote.contributions, local.contributions),
    planned: merge(remote.planned, local.planned),
    recurring: merge(remote.recurring, local.recurring),
    investments: merge(remote.investments, local.investments),
    operations: merge(remote.operations, local.operations),
    prices: merge(remote.prices, local.prices),
    plans: merge(remote.plans, local.plans),
  }
}

export function sameData(a: FinanceData, b: FinanceData) {
  return isEmpty(diffData(a, b)) && isEmpty(diffData(b, a))
}

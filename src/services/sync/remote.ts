import { supabase } from '@/lib/supabase'
import { type FinanceData } from '@/types/models'

import { COLLECTIONS, type SyncOps } from './diff'
import {
  contributionToRow,
  goalToRow,
  investmentToRow,
  operationToRow,
  planToRow,
  priceToRow,
  plannedToRow,
  profileToRow,
  rowToContribution,
  rowToGoal,
  rowToInvestment,
  rowToOperation,
  rowToPlan,
  rowToPrice,
  recurringToRow,
  rowToPlanned,
  rowToRecurring,
  rowToProfile,
  rowToTransaction,
  transactionToRow,
} from './mappers'

const TABLES = {
  goals: 'pfm_goals',
  transactions: 'pfm_transactions',
  contributions: 'pfm_contributions',
  planned: 'pfm_planned',
  recurring: 'pfm_recurring',
  investments: 'pfm_investments',
  operations: 'pfm_investment_ops',
  prices: 'pfm_investment_prices',
  plans: 'pfm_investment_plans',
} as const

const PAGE = 1000

/** Error de Supabase con su código (SQLSTATE) si lo hay. */
export class SyncError extends Error {
  readonly code: string | undefined

  constructor(message: string, code: string | undefined) {
    super(message)
    this.code = code
  }

  /** Sin código SQL = no llegó a la base de datos (sin conexión, servidor caído…). */
  get isNetwork() {
    return !this.code || !/^[0-9A-Z]{5}$/.test(this.code)
  }

  /** Otro dispositivo borró algo de lo que dependía este cambio. */
  get isConflict() {
    return this.code === '23503'
  }
}

function check(error: { message: string; code?: string } | null) {
  if (error) throw new SyncError(error.message, error.code)
}

async function fetchAll<T extends keyof typeof TABLES>(key: T) {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(TABLES[key])
      .select('*')
      .order('created_at')
      .range(from, from + PAGE - 1)
    check(error)
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE) return rows
  }
}

/** Descarga todos los datos del usuario (las políticas RLS filtran por él). */
export async function fetchRemote(userId: string): Promise<FinanceData> {
  const [
    profileRes,
    goals,
    transactions,
    contributions,
    planned,
    recurring,
    investments,
    operations,
    prices,
    plans,
  ] = await Promise.all([
    supabase.from('pfm_profiles').select('*').eq('user_id', userId).maybeSingle(),
    fetchAll('goals'),
    fetchAll('transactions'),
    fetchAll('contributions'),
    fetchAll('planned'),
    fetchAll('recurring'),
    fetchAll('investments'),
    fetchAll('operations'),
    fetchAll('prices'),
    fetchAll('plans'),
  ])
  check(profileRes.error)
  const profile = profileRes.data ? rowToProfile(profileRes.data) : null

  return {
    profile: profile?.profile ?? null,
    settings: { theme: profile?.theme ?? 'system' },
    goals: goals.map((r) => rowToGoal(r)),
    transactions: transactions.map((r) => rowToTransaction(r)),
    contributions: contributions.map((r) => rowToContribution(r)),
    planned: planned.map((r) => rowToPlanned(r)),
    recurring: recurring.map((r) => rowToRecurring(r)),
    investments: investments.map((r) => rowToInvestment(r)),
    operations: operations.map((r) => rowToOperation(r)),
    prices: prices.map((r) => rowToPrice(r)),
    plans: plans.map((r) => rowToPlan(r)),
  }
}

/**
 * Envía los cambios en un orden que respeta las relaciones: primero se crean los
 * objetivos y después lo que depende de ellos; al borrar, al revés.
 */
export async function applyOps(ops: SyncOps, data: FinanceData, userId: string) {
  if (ops.profileChanged && data.profile) {
    const { error } = await supabase
      .from('pfm_profiles')
      .upsert(profileToRow(data.profile, data.settings.theme, userId))
    check(error)
  }

  const toRow = {
    goals: (items: FinanceData['goals']) => items.map((g) => goalToRow(g, userId)),
    transactions: (items: FinanceData['transactions']) =>
      items.map((t) => transactionToRow(t, userId)),
    contributions: (items: FinanceData['contributions']) =>
      items.map((c) => contributionToRow(c, userId)),
    planned: (items: FinanceData['planned']) => items.map((p) => plannedToRow(p, userId)),
  }

  if (ops.upserts.goals.length) {
    check((await supabase.from('pfm_goals').upsert(toRow.goals(ops.upserts.goals))).error)
  }
  if (ops.upserts.recurring.length) {
    check(
      (
        await supabase
          .from('pfm_recurring')
          .upsert(ops.upserts.recurring.map((r) => recurringToRow(r, userId)))
      ).error,
    )
  }
  if (ops.upserts.transactions.length) {
    check(
      (await supabase.from('pfm_transactions').upsert(toRow.transactions(ops.upserts.transactions)))
        .error,
    )
  }
  if (ops.upserts.contributions.length) {
    check(
      (
        await supabase
          .from('pfm_contributions')
          .upsert(toRow.contributions(ops.upserts.contributions))
      ).error,
    )
  }
  if (ops.upserts.planned.length) {
    check((await supabase.from('pfm_planned').upsert(toRow.planned(ops.upserts.planned))).error)
  }

  if (ops.upserts.investments.length) {
    check(
      (
        await supabase
          .from('pfm_investments')
          .upsert(ops.upserts.investments.map((i) => investmentToRow(i, userId)))
      ).error,
    )
  }
  if (ops.upserts.operations.length) {
    check(
      (
        await supabase
          .from('pfm_investment_ops')
          .upsert(ops.upserts.operations.map((o) => operationToRow(o, userId)))
      ).error,
    )
  }

  if (ops.upserts.prices.length) {
    check(
      (
        await supabase
          .from('pfm_investment_prices')
          .upsert(ops.upserts.prices.map((p) => priceToRow(p, userId)))
      ).error,
    )
  }
  if (ops.upserts.plans.length) {
    check(
      (
        await supabase
          .from('pfm_investment_plans')
          .upsert(ops.upserts.plans.map((p) => planToRow(p, userId)))
      ).error,
    )
  }

  for (const key of [...COLLECTIONS].reverse()) {
    const ids = ops.deletes[key]
    if (ids.length) check((await supabase.from(TABLES[key]).delete().in('id', ids)).error)
  }

  if (ops.profileDeleted) {
    check((await supabase.from('pfm_profiles').delete().eq('user_id', userId)).error)
  }
}

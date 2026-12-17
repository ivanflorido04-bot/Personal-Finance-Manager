import { INITIAL_BALANCE_CATEGORY } from '@/features/transactions/categories'
import { isWithinNextDays, monthKey, monthsUntil, toISODate, type ISODate } from '@/lib/dates'
import { type Cents } from '@/lib/money'
import { getInvestedCash } from '@/lib/portfolio'
import { upcomingCharges } from '@/lib/recurring'
import {
  type Contribution,
  type FinanceData,
  type Goal,
  type InvestmentOperation,
  type PlannedPurchase,
  type RecurringExpense,
  type Transaction,
} from '@/types/models'

type Data = Pick<FinanceData, 'transactions' | 'contributions' | 'goals' | 'planned'> & {
  operations?: readonly InvestmentOperation[]
}

export function sumBy<T>(items: readonly T[], fn: (item: T) => number) {
  return items.reduce((acc, item) => acc + fn(item), 0)
}

function signed(t: Transaction) {
  return t.type === 'income' ? t.amount : -t.amount
}

export interface Balances {
  /** Dinero que puedes usar ahora mismo. */
  available: Cents
  /** Dinero apartado en objetivos. */
  saved: Cents
  /** Todo tu dinero: disponible + ahorrado (sin contar lo invertido). */
  total: Cents
}

export function getBalances(
  data: Pick<Data, 'transactions' | 'contributions' | 'operations'>,
): Balances {
  // Lo que se pagó por la cartera ya no está en el disponible (y lo que vuelve, sí).
  const total = sumBy(data.transactions, signed) - getInvestedCash(data.operations ?? [])
  const saved = sumBy(data.contributions, (c) => c.amount)
  return { available: total - saved, saved, total }
}

export function getSavedByGoal(contributions: readonly Contribution[]) {
  const map = new Map<string, Cents>()
  for (const c of contributions) map.set(c.goalId, (map.get(c.goalId) ?? 0) + c.amount)
  return map
}

export interface GoalProgress {
  saved: Cents
  /** 0–1, o null si el objetivo no tiene meta. */
  ratio: number | null
  remaining: Cents
  completed: boolean
  /** Cuánto apartar al mes para llegar a tiempo (si hay meta y fecha). */
  monthlyNeeded: Cents | null
  monthsLeft: number | null
}

export function getGoalProgress(goal: Goal, saved: Cents, now: Date = new Date()): GoalProgress {
  if (goal.target === null) {
    return {
      saved,
      ratio: null,
      remaining: 0,
      completed: false,
      monthlyNeeded: null,
      monthsLeft: null,
    }
  }
  const remaining = Math.max(0, goal.target - saved)
  const completed = remaining === 0
  let monthlyNeeded: Cents | null = null
  let monthsLeft: number | null = null
  if (goal.deadline && !completed) {
    monthsLeft = Math.max(0, monthsUntil(goal.deadline, now))
    monthlyNeeded = Math.ceil(remaining / Math.max(1, monthsLeft))
  }
  return {
    saved,
    ratio: goal.target === 0 ? 1 : Math.min(1, saved / goal.target),
    remaining,
    completed,
    monthlyNeeded,
    monthsLeft,
  }
}

export interface Affordability {
  /** Parte del precio que cubre el objetivo vinculado. */
  coveredByGoal: Cents
  /** Parte que saldría del dinero disponible. */
  fromAvailable: Cents
  /** Lo que falta si no hay suficiente. */
  missing: Cents
  affordable: boolean
}

export function getAffordability(
  purchase: Pick<PlannedPurchase, 'amount' | 'goalId'>,
  available: Cents,
  savedByGoal: Map<string, Cents>,
): Affordability {
  const goalMoney = purchase.goalId ? Math.max(0, savedByGoal.get(purchase.goalId) ?? 0) : 0
  const coveredByGoal = Math.min(goalMoney, purchase.amount)
  const fromAvailable = purchase.amount - coveredByGoal
  const missing = Math.max(0, fromAvailable - Math.max(0, available))
  return { coveredByGoal, fromAvailable, missing, affordable: missing === 0 }
}

/**
 * Lo que queda libre tras reservar las compras pendientes de los próximos `days` días
 * (descontando lo que ya cubren sus objetivos).
 */
/**
 * Lo que queda libre tras reservar las compras pendientes y los gastos fijos de los
 * próximos `days` días (descontando lo que ya cubren los objetivos de las compras).
 */
export function getFreeToSpend(
  data: Data & { recurring?: readonly RecurringExpense[] },
  days = 30,
  now: Date = new Date(),
) {
  const { available } = getBalances(data)
  const savedByGoal = getSavedByGoal(data.contributions)
  const upcoming = data.planned.filter(
    (p) => p.status === 'pending' && p.date !== null && isWithinNextDays(p.date, days, now),
  )
  const reservedPlanned = sumBy(
    upcoming,
    (p) => getAffordability(p, Infinity, savedByGoal).fromAvailable,
  )
  const charges = upcomingCharges(data.recurring ?? [], toISODate(now), days)
  const reservedFixed = sumBy(charges, (c) => c.recurring.amount)
  const reserved = reservedPlanned + reservedFixed
  return {
    free: available - reserved,
    reserved,
    reservedFixed,
    upcomingCount: upcoming.length,
    fixedCount: charges.length,
  }
}

export interface MonthSummary {
  key: string
  /** Ingresos del mes (sin contar el saldo inicial). */
  income: Cents
  expense: Cents
  net: Cents
  /** Porcentaje de los ingresos que no se ha gastado (null si no hubo ingresos). */
  savingsRate: number | null
}

export function getMonthSummary(transactions: readonly Transaction[], key: string): MonthSummary {
  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (monthKey(t.date) !== key || t.categoryId === INITIAL_BALANCE_CATEGORY) continue
    if (t.type === 'income') income += t.amount
    else expense += t.amount
  }
  const net = income - expense
  return { key, income, expense, net, savingsRate: income > 0 ? net / income : null }
}

export interface MonthPoint extends MonthSummary {
  /** Dinero total (disponible + ahorrado) al final del mes. */
  total: Cents
}

export function getMonthlySeries(
  transactions: readonly Transaction[],
  keys: readonly string[],
): MonthPoint[] {
  return keys.map((key) => {
    const summary = getMonthSummary(transactions, key)
    const total = sumBy(
      transactions.filter((t) => monthKey(t.date) <= key),
      signed,
    )
    return { ...summary, total }
  })
}

export interface CategoryTotal {
  categoryId: string
  amount: Cents
  share: number
}

export function getExpensesByCategory(
  transactions: readonly Transaction[],
  key: string,
): CategoryTotal[] {
  const map = new Map<string, Cents>()
  for (const t of transactions) {
    if (t.type !== 'expense' || monthKey(t.date) !== key) continue
    map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount)
  }
  const total = sumBy([...map.values()], (v) => v)
  return [...map.entries()]
    .map(([categoryId, amount]) => ({ categoryId, amount, share: total > 0 ? amount / total : 0 }))
    .sort((a, b) => b.amount - a.amount)
}

/** Movimientos y aportaciones mezclados, del más reciente al más antiguo. */
export type Movement =
  | { kind: 'transaction'; date: ISODate; createdAt: string; item: Transaction }
  | { kind: 'contribution'; date: ISODate; createdAt: string; item: Contribution }

export function getMovements(data: Pick<Data, 'transactions' | 'contributions'>): Movement[] {
  const list: Movement[] = [
    ...data.transactions.map((item) => ({
      kind: 'transaction' as const,
      date: item.date,
      createdAt: item.createdAt,
      item,
    })),
    ...data.contributions.map((item) => ({
      kind: 'contribution' as const,
      date: item.date,
      createdAt: item.createdAt,
      item,
    })),
  ]
  return list.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
}

export function groupByDate<T extends { date: ISODate }>(items: readonly T[]) {
  const groups: { date: ISODate; items: T[] }[] = []
  for (const item of items) {
    const last = groups.at(-1)
    if (last?.date === item.date) last.items.push(item)
    else groups.push({ date: item.date, items: [item] })
  }
  return groups
}

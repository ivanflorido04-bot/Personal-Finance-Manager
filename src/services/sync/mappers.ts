import {
  type ContributionRow,
  type GoalRow,
  type InvestmentOperationRow,
  type InvestmentPlanRow,
  type InvestmentPriceRow,
  type InvestmentRow,
  type PlannedRow,
  type ProfileRow,
  type RecurringRow,
  type TransactionRow,
} from '@/lib/database.types'
import {
  type ColorKey,
  type Contribution,
  type Goal,
  type Investment,
  type InvestmentOperation,
  type InvestmentPlan,
  type InvestmentPrice,
  type PlannedPurchase,
  type Profile,
  type RecurringExpense,
  type ThemePreference,
  type Transaction,
} from '@/types/models'

/** Convierte entre los objetos de la app y las filas de Supabase. */

type Insert<Row> = Omit<Row, 'updated_at'>

const toISO = (value: string) => new Date(value).toISOString()
const theme = (value: string): ThemePreference =>
  value === 'light' || value === 'dark' ? value : 'system'

export const transactionToRow = (t: Transaction, userId: string): Insert<TransactionRow> => ({
  id: t.id,
  user_id: userId,
  type: t.type,
  amount: t.amount,
  category_id: t.categoryId,
  note: t.note,
  date: t.date,
  created_at: t.createdAt,
  recurring_id: t.recurringId ?? null,
})

export const rowToTransaction = (r: TransactionRow): Transaction => ({
  id: r.id,
  type: r.type === 'income' ? 'income' : 'expense',
  amount: r.amount,
  categoryId: r.category_id,
  note: r.note,
  date: r.date,
  createdAt: toISO(r.created_at),
  ...(r.recurring_id ? { recurringId: r.recurring_id } : {}),
})

export const recurringToRow = (r: RecurringExpense, userId: string): Insert<RecurringRow> => ({
  id: r.id,
  user_id: userId,
  name: r.name,
  amount: r.amount,
  category_id: r.categoryId,
  frequency: r.frequency,
  anchor_date: r.anchorDate,
  reminder_days: r.reminderDays,
  auto_add: r.autoAdd,
  paused_at: r.pausedAt,
  last_processed: r.lastProcessed,
  created_at: r.createdAt,
})

const reminder = (days: number): RecurringExpense['reminderDays'] =>
  days === 1 || days === 3 ? days : 0

export const rowToRecurring = (r: RecurringRow): RecurringExpense => ({
  id: r.id,
  name: r.name,
  amount: r.amount,
  categoryId: r.category_id,
  frequency: r.frequency === 'weekly' || r.frequency === 'yearly' ? r.frequency : 'monthly',
  anchorDate: r.anchor_date,
  reminderDays: reminder(r.reminder_days),
  autoAdd: r.auto_add,
  pausedAt: r.paused_at,
  lastProcessed: r.last_processed,
  createdAt: toISO(r.created_at),
})

export const investmentToRow = (i: Investment, userId: string): Insert<InvestmentRow> => ({
  id: i.id,
  user_id: userId,
  name: i.name,
  symbol: i.symbol,
  type: i.type,
  price: i.price,
  price_date: i.priceDate,
  isin: i.isin,
  broker: i.broker,
  exchange: i.exchange,
  sector: i.sector,
  country: i.country,
  notes: i.notes,
  target_share: i.targetShare,
  created_at: i.createdAt,
})

const assetType = (value: string): Investment['type'] =>
  value === 'stock' || value === 'fund' || value === 'crypto' ? value : 'etf'

export const rowToInvestment = (r: InvestmentRow): Investment => ({
  id: r.id,
  name: r.name,
  symbol: r.symbol,
  type: assetType(r.type),
  price: r.price,
  priceDate: r.price_date,
  isin: r.isin,
  broker: r.broker,
  exchange: r.exchange,
  sector: r.sector,
  country: r.country,
  notes: r.notes,
  targetShare: r.target_share === null ? null : Number(r.target_share),
  createdAt: toISO(r.created_at),
})

export const operationToRow = (
  o: InvestmentOperation,
  userId: string,
): Insert<InvestmentOperationRow> => ({
  id: o.id,
  user_id: userId,
  investment_id: o.investmentId,
  kind: o.kind,
  date: o.date,
  quantity: o.quantity,
  amount: o.amount,
  fee: o.fee,
  tax: o.tax,
  // Se mantiene para versiones anteriores de la app.
  affects_balance: o.source === 'available',
  source: o.source,
  note: o.note,
  created_at: o.createdAt,
})

const opKind = (value: string): InvestmentOperation['kind'] =>
  value === 'sell' || value === 'dividend' || value === 'deposit' || value === 'withdrawal'
    ? value
    : 'buy'

const moneySource = (value: string): InvestmentOperation['source'] =>
  value === 'broker' || value === 'external' ? value : 'available'

export const rowToOperation = (r: InvestmentOperationRow): InvestmentOperation => ({
  id: r.id,
  investmentId: r.investment_id,
  kind: opKind(r.kind),
  date: r.date,
  // Postgres devuelve `numeric` como número o como texto según el tamaño.
  quantity: Number(r.quantity),
  amount: r.amount,
  fee: r.fee,
  tax: r.tax,
  source: moneySource(r.source),
  note: r.note,
  createdAt: toISO(r.created_at),
})

export const priceToRow = (p: InvestmentPrice, userId: string): Insert<InvestmentPriceRow> => ({
  id: p.id,
  user_id: userId,
  investment_id: p.investmentId,
  date: p.date,
  price: p.price,
  created_at: new Date().toISOString(),
})

export const rowToPrice = (r: InvestmentPriceRow): InvestmentPrice => ({
  id: r.id,
  investmentId: r.investment_id,
  date: r.date,
  price: r.price,
})

export const planToRow = (p: InvestmentPlan, userId: string): Insert<InvestmentPlanRow> => ({
  id: p.id,
  user_id: userId,
  investment_id: p.investmentId,
  amount: p.amount,
  frequency: p.frequency,
  anchor_date: p.anchorDate,
  last_processed: p.lastProcessed,
  paused_at: p.pausedAt,
  created_at: p.createdAt,
})

export const rowToPlan = (r: InvestmentPlanRow): InvestmentPlan => ({
  id: r.id,
  investmentId: r.investment_id,
  amount: r.amount,
  frequency: r.frequency === 'weekly' || r.frequency === 'yearly' ? r.frequency : 'monthly',
  anchorDate: r.anchor_date,
  lastProcessed: r.last_processed,
  pausedAt: r.paused_at,
  createdAt: toISO(r.created_at),
})

export const goalToRow = (g: Goal, userId: string): Insert<GoalRow> => ({
  id: g.id,
  user_id: userId,
  name: g.name,
  icon: g.icon,
  color: g.color,
  target: g.target,
  deadline: g.deadline,
  created_at: g.createdAt,
})

export const rowToGoal = (r: GoalRow): Goal => ({
  id: r.id,
  name: r.name,
  icon: r.icon,
  color: r.color as ColorKey,
  target: r.target,
  deadline: r.deadline,
  createdAt: toISO(r.created_at),
})

export const contributionToRow = (c: Contribution, userId: string): Insert<ContributionRow> => ({
  id: c.id,
  user_id: userId,
  goal_id: c.goalId,
  amount: c.amount,
  date: c.date,
  created_at: c.createdAt,
})

export const rowToContribution = (r: ContributionRow): Contribution => ({
  id: r.id,
  goalId: r.goal_id,
  amount: r.amount,
  date: r.date,
  createdAt: toISO(r.created_at),
})

export const plannedToRow = (p: PlannedPurchase, userId: string): Insert<PlannedRow> => ({
  id: p.id,
  user_id: userId,
  name: p.name,
  amount: p.amount,
  category_id: p.categoryId,
  priority: p.priority,
  date: p.date,
  goal_id: p.goalId,
  status: p.status,
  done_at: p.doneAt,
  created_at: p.createdAt,
})

export const rowToPlanned = (r: PlannedRow): PlannedPurchase => ({
  id: r.id,
  name: r.name,
  amount: r.amount,
  categoryId: r.category_id,
  priority: r.priority === 'need' ? 'need' : 'want',
  date: r.date,
  goalId: r.goal_id,
  status: r.status === 'done' ? 'done' : 'pending',
  doneAt: r.done_at,
  createdAt: toISO(r.created_at),
})

export const profileToRow = (
  profile: Profile,
  themePreference: ThemePreference,
  userId: string,
): Insert<ProfileRow> => ({
  user_id: userId,
  name: profile.name,
  theme: themePreference,
  created_at: profile.createdAt,
})

export const rowToProfile = (r: ProfileRow): { profile: Profile; theme: ThemePreference } => ({
  profile: { name: r.name, createdAt: toISO(r.created_at) },
  theme: theme(r.theme),
})

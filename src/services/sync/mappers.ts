import {
  type ContributionRow,
  type GoalRow,
  type PlannedRow,
  type ProfileRow,
  type TransactionRow,
} from '@/lib/database.types'
import {
  type ColorKey,
  type Contribution,
  type Goal,
  type PlannedPurchase,
  type Profile,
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
})

export const rowToTransaction = (r: TransactionRow): Transaction => ({
  id: r.id,
  type: r.type === 'income' ? 'income' : 'expense',
  amount: r.amount,
  categoryId: r.category_id,
  note: r.note,
  date: r.date,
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

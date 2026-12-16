import { type ISODate } from '@/lib/dates'
import { type Cents } from '@/lib/money'

/** Colores de sistema disponibles para categorías y objetivos. */
export type ColorKey =
  | 'accent'
  | 'green'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'teal'
  | 'mint'
  | 'indigo'
  | 'purple'
  | 'pink'
  | 'brown'
  | 'gray'

export type TransactionType = 'income' | 'expense'

export interface Transaction {
  id: string
  type: TransactionType
  /** Siempre positivo; el tipo indica si suma o resta. */
  amount: Cents
  categoryId: string
  note: string
  date: ISODate
  createdAt: string
  /** Si lo apuntó un gasto recurrente, cuál. */
  recurringId?: string | null
}

export type RecurringFrequency = 'weekly' | 'monthly' | 'yearly'

/** Gasto que se repite: suscripciones, abonos, cuotas… */
export interface RecurringExpense {
  id: string
  name: string
  amount: Cents
  categoryId: string
  frequency: RecurringFrequency
  /** Primer cobro: marca el día de la semana, del mes o del año en que se repite. */
  anchorDate: ISODate
  /** Días de antelación del aviso (0 = sin aviso). */
  reminderDays: 0 | 1 | 3
  /** Se apunta solo como gasto el día del cobro; si no, se pide confirmación. */
  autoAdd: boolean
  pausedAt: ISODate | null
  /** Último cobro ya apuntado u omitido. */
  lastProcessed: ISODate | null
  createdAt: string
}

export interface Goal {
  id: string
  name: string
  icon: string
  color: ColorKey
  /** Sin meta = hucha libre (p. ej. fondo de emergencia). */
  target: Cents | null
  deadline: ISODate | null
  createdAt: string
}

/** Dinero que se aparta (positivo) o se retira (negativo) de un objetivo. */
export interface Contribution {
  id: string
  goalId: string
  amount: Cents
  date: ISODate
  createdAt: string
}

export type PlannedPriority = 'need' | 'want'

export interface PlannedPurchase {
  id: string
  name: string
  amount: Cents
  categoryId: string
  priority: PlannedPriority
  date: ISODate | null
  goalId: string | null
  status: 'pending' | 'done'
  doneAt: ISODate | null
  createdAt: string
}

export interface Profile {
  name: string
  createdAt: string
}

export type ThemePreference = 'system' | 'light' | 'dark'

export interface Settings {
  theme: ThemePreference
}

/** Todo lo que se guarda (y se exporta en las copias de seguridad). */
export interface FinanceData {
  profile: Profile | null
  transactions: Transaction[]
  goals: Goal[]
  contributions: Contribution[]
  planned: PlannedPurchase[]
  recurring: RecurringExpense[]
  settings: Settings
}

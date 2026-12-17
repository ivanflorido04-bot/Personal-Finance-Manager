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

export type AssetType = 'etf' | 'stock' | 'fund' | 'crypto'

/** Algo en lo que inviertes: un ETF, una acción, un fondo o una cripto. */
export interface Investment {
  id: string
  name: string
  /** Ticker o abreviatura (VWCE, AAPL, BTC…). Puede ir vacío. */
  symbol: string
  type: AssetType
  /** Último precio conocido por unidad, en céntimos de euro (null = aún sin precio). */
  price: Cents | null
  priceDate: ISODate | null
  /** Ficha: todo opcional (cadena vacía = sin rellenar). */
  isin: string
  broker: string
  exchange: string
  sector: string
  country: string
  /** Por qué invertiste, tu tesis, recordatorios… */
  notes: string
  /** Peso que quieres que tenga en tu cartera, en % (null = sin objetivo). */
  targetShare: number | null
  createdAt: string
}

/** Precio apuntado a mano un día concreto: forma el historial de la gráfica. */
export interface InvestmentPrice {
  id: string
  investmentId: string
  date: ISODate
  price: Cents
}

/** Aportación periódica: invertir una cantidad fija cada semana, mes o año. */
export interface InvestmentPlan {
  id: string
  investmentId: string
  amount: Cents
  frequency: RecurringFrequency
  anchorDate: ISODate
  /** Última aportación ya apuntada u omitida. */
  lastProcessed: ISODate | null
  pausedAt: ISODate | null
  createdAt: string
}

export type OperationKind = 'buy' | 'sell' | 'dividend' | 'deposit' | 'withdrawal'

/**
 * De dónde sale (o adónde va) el dinero de una operación:
 * tu disponible en Velto, el efectivo del bróker o dinero que no apuntas en Velto.
 */
export type MoneySource = 'available' | 'broker' | 'external'

/** Compra, venta, dividendo, o ingreso/retirada de efectivo en el bróker. */
export interface InvestmentOperation {
  id: string
  /** Inversión a la que pertenece; null en ingresos y retiradas de efectivo. */
  investmentId: string | null
  kind: OperationKind
  date: ISODate
  /** Participaciones (admite decimales). En dividendos y efectivo, 0. */
  quantity: number
  /** Importe sin comisión: lo pagado, lo cobrado, el dividendo o el efectivo movido. */
  amount: Cents
  fee: Cents
  /** Retención fiscal (en dividendos). El importe neto es amount − fee − tax. */
  tax: Cents
  source: MoneySource
  note: string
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
  investments: Investment[]
  operations: InvestmentOperation[]
  prices: InvestmentPrice[]
  plans: InvestmentPlan[]
  settings: Settings
}

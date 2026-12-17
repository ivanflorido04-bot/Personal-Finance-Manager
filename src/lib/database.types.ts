/**
 * Tipos de las tablas de Supabase que usa la app (prefijo pfm_).
 * Generados a partir del esquema; si cambia la base de datos, hay que regenerarlos
 * (`supabase gen types typescript`) y dejar aquí solo las tablas pfm_.
 */

type TableDef<Row, Insert> = {
  Row: Row
  Insert: Insert
  Update: Partial<Insert>
  Relationships: {
    foreignKeyName: string
    columns: string[]
    isOneToOne: boolean
    referencedRelation: string
    referencedColumns: string[]
  }[]
}

type Timestamps = { created_at: string; updated_at: string }
type Owned = { user_id: string }

export type ProfileRow = Timestamps &
  Owned & {
    name: string
    theme: string
  }

export type GoalRow = Timestamps &
  Owned & {
    id: string
    name: string
    icon: string
    color: string
    target: number | null
    deadline: string | null
  }

export type TransactionRow = Timestamps &
  Owned & {
    id: string
    type: string
    amount: number
    category_id: string
    note: string
    date: string
    recurring_id: string | null
  }

export type InvestmentRow = Timestamps &
  Owned & {
    id: string
    name: string
    symbol: string
    type: string
    price: number | null
    price_date: string | null
    isin: string
    broker: string
    exchange: string
    sector: string
    country: string
    notes: string
    /** `numeric`: llega como número o como texto. */
    target_share: number | string | null
  }

export type InvestmentPriceRow = Timestamps &
  Owned & {
    id: string
    investment_id: string
    date: string
    price: number
  }

export type InvestmentPlanRow = Timestamps &
  Owned & {
    id: string
    investment_id: string
    amount: number
    frequency: string
    anchor_date: string
    last_processed: string | null
    paused_at: string | null
  }

export type InvestmentOperationRow = Timestamps &
  Owned & {
    id: string
    investment_id: string | null
    kind: string
    date: string
    /** `numeric`: llega como número o como texto. */
    quantity: number | string
    amount: number
    fee: number
    tax: number
    affects_balance: boolean
    source: string
    note: string
  }

export type RecurringRow = Timestamps &
  Owned & {
    id: string
    name: string
    amount: number
    category_id: string
    frequency: string
    anchor_date: string
    reminder_days: number
    auto_add: boolean
    paused_at: string | null
    last_processed: string | null
  }

export type ContributionRow = Timestamps &
  Owned & {
    id: string
    goal_id: string
    amount: number
    date: string
  }

export type PlannedRow = Timestamps &
  Owned & {
    id: string
    name: string
    amount: number
    category_id: string
    priority: string
    date: string | null
    goal_id: string | null
    status: string
    done_at: string | null
  }

type InsertOf<Row extends Timestamps> = Omit<Row, 'updated_at' | 'created_at'> & Partial<Timestamps>

export type Database = {
  __InternalSupabase: { PostgrestVersion: '17.1' }
  public: {
    Tables: {
      pfm_profiles: TableDef<ProfileRow, InsertOf<ProfileRow>>
      pfm_goals: TableDef<GoalRow, InsertOf<GoalRow>>
      pfm_transactions: TableDef<TransactionRow, InsertOf<TransactionRow>>
      pfm_contributions: TableDef<ContributionRow, InsertOf<ContributionRow>>
      pfm_planned: TableDef<PlannedRow, InsertOf<PlannedRow>>
      pfm_recurring: TableDef<RecurringRow, InsertOf<RecurringRow>>
      pfm_investments: TableDef<InvestmentRow, InsertOf<InvestmentRow>>
      pfm_investment_ops: TableDef<InvestmentOperationRow, InsertOf<InvestmentOperationRow>>
      pfm_investment_prices: TableDef<InvestmentPriceRow, InsertOf<InvestmentPriceRow>>
      pfm_investment_plans: TableDef<InvestmentPlanRow, InsertOf<InvestmentPlanRow>>
    }
    Views: Record<never, never>
    Functions: Record<never, never>
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}

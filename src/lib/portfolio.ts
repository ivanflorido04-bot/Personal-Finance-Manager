import { addDaysISO, type ISODate } from '@/lib/dates'
import { type Cents } from '@/lib/money'
import {
  type AssetType,
  type Investment,
  type InvestmentOperation,
  type MoneySource,
} from '@/types/models'

/** Cálculos de la cartera. Todo en céntimos; las participaciones admiten decimales. */

export const ASSET_TYPES: readonly AssetType[] = ['etf', 'stock', 'fund', 'crypto']

export const ASSET_LABEL: Record<AssetType, { one: string; many: string }> = {
  etf: { one: 'ETF', many: 'ETFs' },
  stock: { one: 'Acción', many: 'Acciones' },
  fund: { one: 'Fondo indexado', many: 'Fondos' },
  crypto: { one: 'Cripto', many: 'Cripto' },
}

/** Categorías del reparto: los tipos de inversión y el efectivo del bróker. */
export type AllocationKey = AssetType | 'cash'

export const ALLOCATION_LABEL: Record<AllocationKey, string> = {
  etf: 'ETFs',
  stock: 'Acciones',
  fund: 'Fondos',
  crypto: 'Cripto',
  cash: 'Efectivo',
}

/** Colores del reparto (los mismos en claro y oscuro). */
export const ASSET_COLOR: Record<AllocationKey, string> = {
  etf: '#3e5bf0',
  stock: '#9aa9ff',
  fund: '#0a7f95',
  crypto: '#f0a030',
  cash: '#8e8e93',
}

/** Evita restos como 0,30000000000000004 participaciones. */
const roundQty = (q: number) => Math.round(q * 1e8) / 1e8

export const byDate = (a: InvestmentOperation, b: InvestmentOperation) =>
  a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)

export const isCashOp = (op: Pick<InvestmentOperation, 'kind'>) =>
  op.kind === 'deposit' || op.kind === 'withdrawal'

/**
 * Dinero que mueve una operación. En compras, ventas y dividendos, visto desde tu bolsillo
 * (negativo si pagas); en ingresos y retiradas, visto desde el bróker (positivo si entra).
 */
export function cashFlow(op: InvestmentOperation): Cents {
  switch (op.kind) {
    case 'buy':
      return -(op.amount + op.fee)
    case 'sell':
    case 'dividend':
      return op.amount - op.fee
    case 'deposit':
      return op.amount
    case 'withdrawal':
      return -op.amount
  }
}

export interface Position {
  investment: Investment
  /** Participaciones que tienes ahora. */
  quantity: number
  /** Lo que te costaron las que tienes (precio medio × participaciones, con comisiones). */
  cost: Cents
  /** Precio medio por unidad (null si no tienes ninguna). */
  averagePrice: Cents | null
  /** Valor con el último precio conocido (o, sin precio, lo que costaron). */
  value: Cents
  /** Ganancia sin vender. */
  unrealized: Cents
  /** Ganancia de las ventas ya hechas. */
  realized: Cents
  dividends: Cents
  /** Rentabilidad sin vender, en tanto por uno (null sin coste). */
  returnRatio: number | null
  /** Precio que se ha usado para el valor. */
  price: Cents | null
  /** Fecha de ese precio (la de la última operación si no hay precio apuntado). */
  priceDate: ISODate | null
}

/**
 * Recorre las operaciones en orden con el método del precio medio: al vender, el coste
 * sale a precio medio y la diferencia es la ganancia realizada.
 */
export function getPosition(
  investment: Investment,
  operations: readonly InvestmentOperation[],
  until?: ISODate,
): Position {
  let quantity = 0
  let cost = 0
  let realized = 0
  let dividends = 0
  let lastPrice: Cents | null = null
  let lastDate: ISODate | null = null

  const ops = operations
    .filter((o) => o.investmentId === investment.id && (!until || o.date <= until))
    .sort(byDate)

  for (const op of ops) {
    if (op.kind === 'dividend') {
      dividends += op.amount - op.fee
      continue
    }
    if (op.kind !== 'buy' && op.kind !== 'sell') continue
    if (op.quantity > 0) {
      lastPrice = Math.round(op.amount / op.quantity)
      lastDate = op.date
    }
    if (op.kind === 'buy') {
      quantity = roundQty(quantity + op.quantity)
      cost += op.amount + op.fee
    } else {
      const sold = Math.min(op.quantity, quantity)
      const costOut = quantity > 0 ? Math.round((cost * sold) / quantity) : 0
      realized += op.amount - op.fee - costOut
      cost -= costOut
      quantity = roundQty(quantity - sold)
      if (quantity === 0) cost = 0
    }
  }

  const useCurrent = investment.price !== null && (!until || (investment.priceDate ?? '') <= until)
  const price = useCurrent ? investment.price : lastPrice
  const value = price === null ? cost : Math.round(quantity * price)
  return {
    investment,
    quantity,
    cost,
    averagePrice: quantity > 0 ? Math.round(cost / quantity) : null,
    value,
    unrealized: value - cost,
    realized,
    dividends,
    returnRatio: cost > 0 ? value / cost - 1 : null,
    price,
    priceDate: useCurrent ? investment.priceDate : lastDate,
  }
}

/** Efectivo en el bróker: ingresos − retiradas ± lo que se compró o cobró desde él. */
export function getBrokerCash(operations: readonly InvestmentOperation[], until?: ISODate): Cents {
  let cash = 0
  for (const op of operations) {
    if (until && op.date > until) continue
    if (isCashOp(op)) cash += cashFlow(op)
    else if (op.source === 'broker') cash += cashFlow(op)
  }
  return cash
}

export interface PortfolioSummary {
  /** Todas las inversiones, de más a menos valor (las vendidas del todo, al final). */
  positions: Position[]
  /** Solo las que tienes ahora. */
  held: Position[]
  /** Valor de las inversiones (sin el efectivo). */
  holdingsValue: Cents
  /** Efectivo en el bróker. */
  cash: Cents
  /** Valor total: inversiones + efectivo. */
  value: Cents
  cost: Cents
  unrealized: Cents
  realized: Cents
  dividends: Cents
  /** Ganancia sin vender + ventas + dividendos. */
  totalResult: Cents
  returnRatio: number | null
  /** Reparto del valor total por categoría, de mayor a menor (solo con valor). */
  allocation: { key: AllocationKey; value: Cents; share: number }[]
}

export function getPortfolio(
  investments: readonly Investment[],
  operations: readonly InvestmentOperation[],
  until?: ISODate,
): PortfolioSummary {
  const positions = investments
    .map((inv) => getPosition(inv, operations, until))
    .sort((a, b) => Number(b.quantity > 0) - Number(a.quantity > 0) || b.value - a.value)
  const held = positions.filter((p) => p.quantity > 0)
  const sum = (fn: (p: Position) => number) => positions.reduce((acc, p) => acc + fn(p), 0)
  const holdingsValue = sum((p) => p.value)
  const cash = Math.max(0, getBrokerCash(operations, until))
  const value = holdingsValue + cash
  const cost = sum((p) => p.cost)
  const unrealized = holdingsValue - cost
  const realized = sum((p) => p.realized)
  const dividends = sum((p) => p.dividends)
  const keys: AllocationKey[] = [...ASSET_TYPES, 'cash']
  const allocation = keys
    .map((key) => {
      const v = key === 'cash' ? cash : sum((p) => (p.investment.type === key ? p.value : 0))
      return { key, value: v, share: value > 0 ? v / value : 0 }
    })
    .filter((a) => a.value > 0)
    .sort((a, b) => b.value - a.value)
  return {
    positions,
    held,
    holdingsValue,
    cash,
    value,
    cost,
    unrealized,
    realized,
    dividends,
    totalResult: unrealized + realized + dividends,
    returnRatio: cost > 0 ? holdingsValue / cost - 1 : null,
    allocation,
  }
}

/** Dinero que ha salido de tu disponible por la cartera (negativo si ha vuelto más). */
export function getInvestedCash(operations: readonly InvestmentOperation[]): Cents {
  let total = 0
  for (const op of operations) {
    if (op.source !== 'available') continue
    // Un ingreso en el bróker sale del disponible; una compra pagada desde él, también.
    total += isCashOp(op) ? cashFlow(op) : -cashFlow(op)
  }
  return total
}

export interface ValuePoint {
  date: ISODate
  /** Valor total (con el efectivo, salvo en una sola inversión). */
  value: Cents
  cost: Cents
  cash: Cents
}

/**
 * Evolución del valor: un punto por cada día con operaciones y otro hoy. Solo se
 * conocen los precios de las operaciones y el último apuntado: no se inventa nada entre medias.
 */
export function getValueSeries(
  investments: readonly Investment[],
  operations: readonly InvestmentOperation[],
  todayDate: ISODate,
  investmentId?: string,
): ValuePoint[] {
  const invs = investmentId ? investments.filter((i) => i.id === investmentId) : investments
  const ops = investmentId ? operations.filter((o) => o.investmentId === investmentId) : operations
  const priceDates = invs.flatMap((i) => (i.priceDate ? [i.priceDate] : []))
  const dates = [...new Set([...ops.map((o) => o.date), ...priceDates, todayDate])]
    .filter((d) => d <= todayDate)
    .sort()
  return dates.map((date) => {
    const p = getPortfolio(invs, ops, date === todayDate ? undefined : date)
    return investmentId
      ? { date, value: p.holdingsValue, cost: p.cost, cash: 0 }
      : { date, value: p.value, cost: p.cost, cash: p.cash }
  })
}

export type Period = '1D' | '1S' | '1M' | '3M' | '1A' | 'Todo'

export const PERIODS: readonly Period[] = ['1D', '1S', '1M', '3M', '1A', 'Todo']

const PERIOD_DAYS: Record<Period, number | null> = {
  '1D': 1,
  '1S': 7,
  '1M': 30,
  '3M': 91,
  '1A': 365,
  Todo: null,
}

/** Recorta la serie al periodo, empezando con el valor que había el primer día. */
export function cutSeries(points: readonly ValuePoint[], period: Period, today: ISODate) {
  const days = PERIOD_DAYS[period]
  if (days === null || points.length === 0) return [...points]
  const from = addDaysISO(today, -days)
  const before = points.filter((p) => p.date < from).at(-1)
  const inside = points.filter((p) => p.date >= from)
  return before ? [{ ...before, date: from }, ...inside] : inside
}

/** Formatea participaciones: hasta 8 decimales, sin ceros sobrantes. */
export function formatQuantity(q: number) {
  return q.toLocaleString('es-ES', { maximumFractionDigits: 8 })
}

/** "0,0085" o "12.5" → 0.0085 / 12.5 (hasta 8 decimales). */
export function parseQuantity(input: string): number | null {
  const raw = input.trim().replace(/\s/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,8})?$/.test(raw)) return null
  const value = Number(raw)
  return value > 0 ? value : null
}

/** Rentabilidad con signo: +10,8 % / −9,8 %. */
export function formatReturn(ratio: number) {
  const pct = (Math.abs(ratio) * 100).toLocaleString('es-ES', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return `${ratio > 0.0005 ? '+' : ratio < -0.0005 ? '−' : ''}${pct} %`
}

/** Operaciones antiguas guardadas con `affectsBalance` en lugar de `source`. */
export function migrateOperation(
  op: Omit<InvestmentOperation, 'source'> & { source?: MoneySource; affectsBalance?: boolean },
): InvestmentOperation {
  const { affectsBalance, ...rest } = op
  return {
    ...rest,
    source: op.source ?? (affectsBalance === false ? 'external' : 'available'),
  }
}

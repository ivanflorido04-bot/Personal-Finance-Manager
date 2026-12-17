import { addDaysISO, type ISODate } from '@/lib/dates'
import { type Cents } from '@/lib/money'
import { type AssetType, type Investment, type InvestmentOperation } from '@/types/models'

/** Cálculos de la cartera. Todo en céntimos; las participaciones admiten decimales. */

export const ASSET_TYPES: readonly AssetType[] = ['etf', 'stock', 'fund', 'crypto']

export const ASSET_LABEL: Record<AssetType, { one: string; many: string }> = {
  etf: { one: 'ETF', many: 'ETFs' },
  stock: { one: 'Acción', many: 'Acciones' },
  fund: { one: 'Fondo indexado', many: 'Fondos' },
  crypto: { one: 'Cripto', many: 'Cripto' },
}

/** Colores del reparto (los mismos en claro y oscuro). */
export const ASSET_COLOR: Record<AssetType, string> = {
  etf: '#3e5bf0',
  stock: '#9aa9ff',
  fund: '#0a7f95',
  crypto: '#f0a030',
}

/** Evita restos como 0,30000000000000004 participaciones. */
const roundQty = (q: number) => Math.round(q * 1e8) / 1e8

const byDate = (a: InvestmentOperation, b: InvestmentOperation) =>
  a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)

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

  const ops = operations
    .filter((o) => o.investmentId === investment.id && (!until || o.date <= until))
    .sort(byDate)

  for (const op of ops) {
    if (op.kind === 'dividend') {
      dividends += op.amount - op.fee
      continue
    }
    if (op.quantity > 0) lastPrice = Math.round(op.amount / op.quantity)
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
  }
}

export interface PortfolioSummary {
  positions: Position[]
  value: Cents
  cost: Cents
  unrealized: Cents
  realized: Cents
  dividends: Cents
  returnRatio: number | null
  /** Reparto del valor por tipo, de mayor a menor (solo tipos con valor). */
  allocation: { type: AssetType; value: Cents; share: number }[]
}

export function getPortfolio(
  investments: readonly Investment[],
  operations: readonly InvestmentOperation[],
  until?: ISODate,
): PortfolioSummary {
  const positions = investments
    .map((inv) => getPosition(inv, operations, until))
    .sort((a, b) => b.value - a.value)
  const sum = (fn: (p: Position) => number) => positions.reduce((acc, p) => acc + fn(p), 0)
  const value = sum((p) => p.value)
  const cost = sum((p) => p.cost)
  const allocation = ASSET_TYPES.map((type) => {
    const v = sum((p) => (p.investment.type === type ? p.value : 0))
    return { type, value: v, share: value > 0 ? v / value : 0 }
  })
    .filter((a) => a.value > 0)
    .sort((a, b) => b.value - a.value)
  return {
    positions,
    value,
    cost,
    unrealized: value - cost,
    realized: sum((p) => p.realized),
    dividends: sum((p) => p.dividends),
    returnRatio: cost > 0 ? value / cost - 1 : null,
    allocation,
  }
}

/** Dinero que ha salido de tu disponible por la cartera (negativo si ha vuelto más). */
export function getInvestedCash(operations: readonly InvestmentOperation[]): Cents {
  let total = 0
  for (const op of operations) {
    if (!op.affectsBalance) continue
    if (op.kind === 'buy') total += op.amount + op.fee
    else total -= op.amount - op.fee
  }
  return total
}

export interface ValuePoint {
  date: ISODate
  value: Cents
  cost: Cents
}

/**
 * Evolución del valor: un punto por cada día con operaciones y otro hoy. Entre medias
 * solo se conocen los precios de las operaciones; con datos de bolsa habrá más puntos.
 */
export function getValueSeries(
  investments: readonly Investment[],
  operations: readonly InvestmentOperation[],
  todayDate: ISODate,
  investmentId?: string,
): ValuePoint[] {
  const invs = investmentId ? investments.filter((i) => i.id === investmentId) : investments
  const ids = new Set(invs.map((i) => i.id))
  const ops = operations.filter((o) => ids.has(o.investmentId))
  const dates = [...new Set([...ops.map((o) => o.date), todayDate])]
    .filter((d) => d <= todayDate)
    .sort()
  return dates.map((date) => {
    const p = getPortfolio(invs, ops, date === todayDate ? undefined : date)
    return { date, value: p.value, cost: p.cost }
  })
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

export type Period = '1M' | '6M' | '1A' | 'Todo'

const PERIOD_DAYS: Record<Period, number | null> = { '1M': 30, '6M': 182, '1A': 365, Todo: null }

/** Recorta la serie al periodo, empezando con el valor que había el primer día. */
export function cutSeries(points: readonly ValuePoint[], period: Period, today: ISODate) {
  const days = PERIOD_DAYS[period]
  if (days === null || points.length === 0) return [...points]
  const from = addDaysISO(today, -days)
  const before = points.filter((p) => p.date < from).at(-1)
  const inside = points.filter((p) => p.date >= from)
  return before ? [{ ...before, date: from }, ...inside] : inside
}

/** Rentabilidad con signo: +10,8 % / −9,8 %. */
export function formatReturn(ratio: number) {
  const pct = (ratio * 100).toLocaleString('es-ES', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return `${ratio > 0 ? '+' : ratio < 0 ? '−' : ''}${pct.replace('-', '')} %`
}

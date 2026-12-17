import { addDaysISO, type ISODate } from '@/lib/dates'
import { type Cents } from '@/lib/money'
import { dayAfter, daysFrom, nextOccurrenceFrom, occurrencesBetween } from '@/lib/recurring'
import {
  type AssetType,
  type Investment,
  type InvestmentOperation,
  type InvestmentPlan,
  type InvestmentPrice,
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
      return op.amount - op.fee
    case 'dividend':
      return op.amount - op.fee - op.tax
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
  prices: readonly InvestmentPrice[] = [],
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
      dividends += op.amount - op.fee - op.tax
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

  // El precio más reciente entre el historial apuntado, el actual y el de las operaciones.
  let price = lastPrice
  let priceDate = lastDate
  const manual = prices
    .filter((pr) => pr.investmentId === investment.id && (!until || pr.date <= until))
    .map((pr) => ({ date: pr.date, price: pr.price }))
  if (
    investment.price !== null &&
    investment.priceDate &&
    (!until || investment.priceDate <= until)
  )
    manual.push({ date: investment.priceDate, price: investment.price })
  for (const m of manual) {
    if (priceDate === null || m.date >= priceDate) {
      price = m.price
      priceDate = m.date
    }
  }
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
    priceDate,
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
  prices: readonly InvestmentPrice[] = [],
): PortfolioSummary {
  const positions = investments
    .map((inv) => getPosition(inv, operations, until, prices))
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
  prices: readonly InvestmentPrice[] = [],
): ValuePoint[] {
  const invs = investmentId ? investments.filter((i) => i.id === investmentId) : investments
  const ops = investmentId ? operations.filter((o) => o.investmentId === investmentId) : operations
  const ids = new Set(invs.map((i) => i.id))
  const history = prices.filter((pr) => ids.has(pr.investmentId))
  const priceDates = [
    ...invs.flatMap((i) => (i.priceDate ? [i.priceDate] : [])),
    ...history.map((pr) => pr.date),
  ]
  const dates = [...new Set([...ops.map((o) => o.date), ...priceDates, todayDate])]
    .filter((d) => d <= todayDate)
    .sort()
  return dates.map((date) => {
    const p = getPortfolio(invs, ops, date === todayDate ? undefined : date, history)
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

/** Operaciones de versiones anteriores: `affectsBalance` en lugar de `source`, sin `tax`. */
export function migrateOperation(
  op: Omit<InvestmentOperation, 'source' | 'tax'> & {
    source?: MoneySource | undefined
    affectsBalance?: boolean | undefined
    tax?: number | undefined
  },
): InvestmentOperation {
  const { affectsBalance, ...rest } = op
  return {
    ...rest,
    tax: op.tax ?? 0,
    source: op.source ?? (affectsBalance === false ? 'external' : 'available'),
  }
}

type InvestmentDetails =
  'isin' | 'broker' | 'exchange' | 'sector' | 'country' | 'notes' | 'targetShare'

/** Inversiones de versiones anteriores, sin ficha ni objetivo. */
export function migrateInvestment(
  inv: Omit<Investment, InvestmentDetails> & {
    [K in InvestmentDetails]?: Investment[K] | undefined
  },
): Investment {
  return {
    ...inv,
    isin: inv.isin ?? '',
    broker: inv.broker ?? '',
    exchange: inv.exchange ?? '',
    sector: inv.sector ?? '',
    country: inv.country ?? '',
    notes: inv.notes ?? '',
    targetShare: inv.targetShare ?? null,
  }
}

/* ───────────── Rentabilidad ───────────── */

export interface Flow {
  date: ISODate
  /** Visto desde tu bolsillo: negativo si metes dinero, positivo si lo sacas. */
  amount: Cents
}

/**
 * Dinero que entra y sale de tu bolsillo hacia la cartera. Con el efectivo incluido, las
 * operaciones pagadas desde el bróker son internas y cuentan los ingresos y retiradas.
 */
export function investorFlows(
  operations: readonly InvestmentOperation[],
  { withCash }: { withCash: boolean },
): Flow[] {
  const flows: Flow[] = []
  for (const op of operations) {
    if (isCashOp(op)) {
      if (withCash) flows.push({ date: op.date, amount: -cashFlow(op) })
    } else if (!withCash || op.source !== 'broker') {
      flows.push({ date: op.date, amount: cashFlow(op) })
    }
  }
  return flows
}

const YEAR_MS = 365 * 24 * 3600 * 1000
const toTime = (d: ISODate) => Date.parse(`${d}T00:00:00Z`)

/**
 * Rentabilidad anual equivalente (TIR, como la TAE): la tasa que iguala lo que metiste y
 * sacaste, cada cosa en su fecha, con lo que vale hoy. null si no se puede calcular.
 */
export function xirr(flows: readonly Flow[]): number | null {
  const list = flows.filter((f) => f.amount !== 0)
  if (!list.some((f) => f.amount < 0) || !list.some((f) => f.amount > 0)) return null
  const times = list.map((f) => toTime(f.date))
  const t0 = Math.min(...times)
  // Menos de un mes: una cifra anual no significaría nada.
  if ((Math.max(...times) - t0) / YEAR_MS < 1 / 12) return null
  const npv = (rate: number) =>
    list.reduce(
      (acc, f, i) => acc + f.amount / (1 + rate) ** (((times[i] ?? t0) - t0) / YEAR_MS),
      0,
    )
  // Bisección entre −99 % y +1.000 %: siempre converge si hay cambio de signo.
  let lo = -0.99
  let hi = 10
  let fLo = npv(lo)
  if (fLo * npv(hi) > 0) return null
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    const fMid = npv(mid)
    if (Math.abs(fMid) < 0.5 || hi - lo < 1e-7) return mid
    if (fLo * fMid < 0) {
      hi = mid
    } else {
      lo = mid
      fLo = fMid
    }
  }
  return (lo + hi) / 2
}

/** Rentabilidad anual de la cartera entera (con el efectivo) o de una inversión. */
export function annualReturn(
  operations: readonly InvestmentOperation[],
  finalValue: Cents,
  today: ISODate,
  { withCash }: { withCash: boolean },
) {
  return xirr([...investorFlows(operations, { withCash }), { date: today, amount: finalValue }])
}

/** Lo que has metido (positivo) o sacado (negativo) de la cartera cada mes ("2026-03"). */
export function contributionsByMonth(operations: readonly InvestmentOperation[]) {
  const map = new Map<string, Cents>()
  for (const f of investorFlows(operations, { withCash: true })) {
    const key = f.date.slice(0, 7)
    map.set(key, (map.get(key) ?? 0) - f.amount)
  }
  return map
}

export function totalFees(operations: readonly InvestmentOperation[]) {
  return operations.reduce((acc, op) => acc + op.fee, 0)
}

/* ───────────── Dividendos ───────────── */

export interface DividendYear {
  year: string
  gross: Cents
  tax: Cents
  fees: Cents
  net: Cents
  count: number
}

export function dividendsByYear(operations: readonly InvestmentOperation[]): DividendYear[] {
  const map = new Map<string, DividendYear>()
  for (const op of operations) {
    if (op.kind !== 'dividend') continue
    const year = op.date.slice(0, 4)
    const d = map.get(year) ?? { year, gross: 0, tax: 0, fees: 0, net: 0, count: 0 }
    d.gross += op.amount
    d.tax += op.tax
    d.fees += op.fee
    d.net += op.amount - op.fee - op.tax
    d.count += 1
    map.set(year, d)
  }
  return [...map.values()].sort((a, b) => b.year.localeCompare(a.year))
}

/** Dividendos brutos de los últimos 12 meses, sobre el valor y sobre lo que te costó. */
export function dividendYield(
  position: Position,
  operations: readonly InvestmentOperation[],
  today: ISODate,
) {
  const from = addDaysISO(today, -365)
  const gross = operations
    .filter(
      (o) =>
        o.kind === 'dividend' &&
        o.investmentId === position.investment.id &&
        o.date > from &&
        o.date <= today,
    )
    .reduce((acc, o) => acc + o.amount, 0)
  return {
    last12: gross,
    onValue: position.value > 0 && gross > 0 ? gross / position.value : null,
    onCost: position.cost > 0 && gross > 0 ? gross / position.cost : null,
  }
}

/** Retención general en España sobre los dividendos. */
export const DEFAULT_WITHHOLDING = 0.19

/* ───────────── Informe para la renta (FIFO) ───────────── */

export interface TaxSale {
  operation: InvestmentOperation
  investment: Investment | undefined
  /** Valor de transmisión: lo que recibiste, menos comisiones. */
  proceeds: Cents
  /** Valor de adquisición de lo vendido, por orden de compra (FIFO), con comisiones. */
  cost: Cents
  gain: Cents
}

export interface TaxReport {
  year: string
  sales: TaxSale[]
  gains: Cents
  losses: Cents
  net: Cents
  dividends: DividendYear | null
}

/**
 * Ganancias y pérdidas de las ventas de un año con el método FIFO (las primeras
 * participaciones compradas son las primeras que se venden), como pide Hacienda.
 */
export function getTaxReport(
  investments: readonly Investment[],
  operations: readonly InvestmentOperation[],
  year: string,
): TaxReport {
  const byId = new Map(investments.map((i) => [i.id, i]))
  const lots = new Map<string, { qty: number; unitCost: number }[]>()
  const sales: TaxSale[] = []
  for (const op of [...operations].sort(byDate)) {
    if (!op.investmentId || (op.kind !== 'buy' && op.kind !== 'sell') || op.quantity <= 0) continue
    const queue = lots.get(op.investmentId) ?? []
    lots.set(op.investmentId, queue)
    if (op.kind === 'buy') {
      queue.push({ qty: op.quantity, unitCost: (op.amount + op.fee) / op.quantity })
      continue
    }
    let left = op.quantity
    let cost = 0
    while (left > 0 && queue.length > 0) {
      const lot = queue[0]
      if (!lot) break
      const take = Math.min(lot.qty, left)
      cost += take * lot.unitCost
      lot.qty = roundQty(lot.qty - take)
      left = roundQty(left - take)
      if (lot.qty <= 0) queue.shift()
    }
    if (op.date.startsWith(year)) {
      const proceeds = op.amount - op.fee
      const rounded = Math.round(cost)
      sales.push({
        operation: op,
        investment: byId.get(op.investmentId),
        proceeds,
        cost: rounded,
        gain: proceeds - rounded,
      })
    }
  }
  const gains = sales.reduce((acc, s) => acc + Math.max(0, s.gain), 0)
  const losses = sales.reduce((acc, s) => acc + Math.min(0, s.gain), 0)
  return {
    year,
    sales: sales.reverse(),
    gains,
    losses,
    net: gains + losses,
    dividends: dividendsByYear(operations).find((d) => d.year === year) ?? null,
  }
}

/** Años con ventas o dividendos (y el actual), del más reciente al más antiguo. */
export function taxYears(operations: readonly InvestmentOperation[], today: ISODate) {
  const years = new Set([today.slice(0, 4)])
  for (const op of operations)
    if (op.kind === 'sell' || op.kind === 'dividend') years.add(op.date.slice(0, 4))
  return [...years].sort().reverse()
}

/* ───────────── Objetivo y rebalanceo ───────────── */

export interface RebalanceRow {
  position: Position
  /** Objetivo normalizado (las inversiones con objetivo suman 1). */
  target: number
  current: number
  /** Cuánto comprar con la aportación. */
  buy: Cents
  /** Lo que falta (positivo) o sobra (negativo) hoy para estar en el objetivo. */
  gap: Cents
}

/**
 * Reparte una aportación entre las inversiones con objetivo para acercarse al reparto
 * ideal sin vender nada: primero se llena lo que falta y, si sobra, según los objetivos.
 */
export function getRebalance(positions: readonly Position[], contribution: Cents): RebalanceRow[] {
  const targeted = positions.filter((p) => (p.investment.targetShare ?? 0) > 0)
  const sumTargets = targeted.reduce((acc, p) => acc + (p.investment.targetShare ?? 0), 0)
  if (targeted.length === 0 || sumTargets <= 0) return []
  const extra = Math.max(0, contribution)
  const value = targeted.reduce((acc, p) => acc + p.value, 0)
  const after = value + extra
  const rows = targeted.map((p) => {
    const target = (p.investment.targetShare ?? 0) / sumTargets
    return {
      position: p,
      target,
      current: value > 0 ? p.value / value : 0,
      need: Math.max(0, target * after - p.value),
      gap: Math.round(target * value - p.value),
    }
  })
  const totalNeed = rows.reduce((acc, r) => acc + r.need, 0)
  const scale = totalNeed > 0 ? Math.min(1, extra / totalNeed) : 0
  const leftover = Math.max(0, extra - totalNeed * scale)
  return rows.map(({ need, ...r }) => ({
    ...r,
    buy: Math.round(need * scale + leftover * r.target),
  }))
}

/* ───────────── Aportaciones periódicas ───────────── */

export function dueContributions(plan: InvestmentPlan, today: ISODate): ISODate[] {
  if (plan.pausedAt) return []
  return occurrencesBetween(plan, plan.lastProcessed, today)
}

export function nextContribution(plan: InvestmentPlan, today: ISODate): ISODate | null {
  if (plan.pausedAt) return null
  const from =
    plan.lastProcessed && plan.lastProcessed >= today ? dayAfter(plan.lastProcessed) : today
  return nextOccurrenceFrom(plan, from)
}

/* ───────────── Precios ───────────── */

/** Días sin actualizar el precio a partir de los cuales se avisa. */
export const STALE_PRICE_DAYS = 7

/** Inversiones que tienes con el precio sin apuntar o de hace más de una semana. */
export function stalePositions(positions: readonly Position[], today: ISODate) {
  return positions.filter(
    (p) =>
      p.quantity > 0 &&
      (p.investment.priceDate === null ||
        daysFrom(p.investment.priceDate, today) > STALE_PRICE_DAYS),
  )
}

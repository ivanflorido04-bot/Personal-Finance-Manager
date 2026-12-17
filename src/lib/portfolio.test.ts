import { type Investment, type InvestmentOperation } from '@/types/models'

import {
  cutSeries,
  formatReturn,
  getBrokerCash,
  annualReturn,
  contributionsByMonth,
  dividendsByYear,
  getInvestedCash,
  getRebalance,
  getTaxReport,
  xirr,
  migrateOperation,
  getPortfolio,
  getPosition,
  getValueSeries,
  parseQuantity,
} from './portfolio'

const inv = (over: Partial<Investment> = {}): Investment => ({
  id: 'vwce',
  name: 'Vanguard FTSE All-World',
  symbol: 'VWCE',
  type: 'etf',
  price: null,
  priceDate: null,
  isin: '',
  broker: '',
  exchange: '',
  sector: '',
  country: '',
  notes: '',
  targetShare: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...over,
})

let n = 0
const op = (over: Partial<InvestmentOperation>): InvestmentOperation => ({
  id: `op${String(++n)}`,
  investmentId: 'vwce',
  kind: 'buy',
  date: '2026-01-10',
  quantity: 0,
  amount: 0,
  fee: 0,
  tax: 0,
  source: 'available',
  note: '',
  createdAt: `2026-01-01T00:00:0${String(n % 10)}.000Z`,
  ...over,
})

describe('getPosition', () => {
  it('calcula participaciones, precio medio y ganancia con el último precio', () => {
    const ops = [
      op({ date: '2026-01-10', quantity: 10, amount: 100_000, fee: 200 }),
      op({ date: '2026-02-10', quantity: 2, amount: 24_000 }),
    ]
    const p = getPosition(inv({ price: 13_000, priceDate: '2026-03-01' }), ops)
    expect(p.quantity).toBe(12)
    expect(p.cost).toBe(124_200)
    expect(p.averagePrice).toBe(10_350)
    expect(p.value).toBe(156_000)
    expect(p.unrealized).toBe(31_800)
  })

  it('al vender saca el coste a precio medio y apunta la ganancia realizada', () => {
    const ops = [
      op({ date: '2026-01-10', quantity: 10, amount: 100_000 }),
      op({ kind: 'sell', date: '2026-02-10', quantity: 4, amount: 48_000, fee: 100 }),
    ]
    const p = getPosition(inv(), ops)
    expect(p.quantity).toBe(6)
    expect(p.cost).toBe(60_000)
    expect(p.realized).toBe(7_900)
    // Sin precio apuntado, usa el de la última operación.
    expect(p.value).toBe(72_000)
  })

  it('admite participaciones con decimales sin restos', () => {
    const ops = [
      op({ quantity: 0.1, amount: 500 }),
      op({ quantity: 0.2, amount: 1_000 }),
      op({ kind: 'sell', quantity: 0.3, amount: 1_800 }),
    ]
    const p = getPosition(inv(), ops)
    expect(p.quantity).toBe(0)
    expect(p.cost).toBe(0)
    expect(p.realized).toBe(300)
  })

  it('suma los dividendos aparte', () => {
    const p = getPosition(inv(), [
      op({ quantity: 1, amount: 10_000 }),
      op({ kind: 'dividend', amount: 250, fee: 50 }),
    ])
    expect(p.dividends).toBe(200)
    expect(p.cost).toBe(10_000)
  })
})

describe('getPortfolio', () => {
  it('reparte el valor por tipo', () => {
    const btc = inv({ id: 'btc', name: 'Bitcoin', symbol: 'BTC', type: 'crypto' })
    const p = getPortfolio(
      [inv(), btc],
      [
        op({ quantity: 3, amount: 30_000 }),
        op({ investmentId: 'btc', quantity: 0.01, amount: 10_000 }),
      ],
    )
    expect(p.value).toBe(40_000)
    expect(p.allocation.map((a) => [a.key, a.share])).toEqual([
      ['etf', 0.75],
      ['crypto', 0.25],
    ])
  })
})

describe('getInvestedCash', () => {
  it('resta las compras y suma ventas y dividendos que tocan el disponible', () => {
    expect(
      getInvestedCash([
        op({ quantity: 1, amount: 10_000, fee: 100 }),
        op({ kind: 'sell', quantity: 1, amount: 12_000, fee: 100 }),
        op({ kind: 'dividend', amount: 300 }),
        op({ quantity: 1, amount: 50_000, source: 'external' }),
      ]),
    ).toBe(10_100 - 11_900 - 300)
  })
})

describe('series', () => {
  it('da un punto por operación y otro hoy, y recorta por periodo', () => {
    const ops = [
      op({ date: '2025-01-10', quantity: 1, amount: 10_000 }),
      op({ date: '2026-06-10', quantity: 1, amount: 12_000 }),
    ]
    const series = getValueSeries(
      [inv({ price: 15_000, priceDate: '2026-07-01' })],
      ops,
      '2026-07-01',
    )
    expect(series.map((p) => [p.date, p.value])).toEqual([
      ['2025-01-10', 10_000],
      ['2026-06-10', 24_000],
      ['2026-07-01', 30_000],
    ])
    const month = cutSeries(series, '1M', '2026-07-01')
    expect(month[0]).toEqual({ date: '2026-06-01', value: 10_000, cost: 10_000, cash: 0 })
    expect(month).toHaveLength(3)
  })
})

describe('formato', () => {
  it('lee participaciones con coma o punto', () => {
    expect(parseQuantity('0,0085')).toBe(0.0085)
    expect(parseQuantity('12.5')).toBe(12.5)
    expect(parseQuantity('0')).toBeNull()
    expect(parseQuantity('1,123456789')).toBeNull()
  })

  it('muestra la rentabilidad con signo', () => {
    expect(formatReturn(0.108)).toBe('+10,8 %')
    expect(formatReturn(-0.098)).toBe('−9,8 %')
  })
})

describe('efectivo del bróker', () => {
  const ops = () => [
    op({ kind: 'deposit', investmentId: null, amount: 100_000 }),
    op({ quantity: 2, amount: 60_000, fee: 100, source: 'broker' }),
    op({ kind: 'dividend', amount: 500, source: 'broker' }),
    op({ kind: 'withdrawal', investmentId: null, amount: 10_000 }),
  ]

  it('suma ingresos, resta retiradas y lo que se compra desde el bróker', () => {
    expect(getBrokerCash(ops())).toBe(100_000 - 60_100 + 500 - 10_000)
  })

  it('el ingreso desde el disponible lo resta del disponible; lo demás no', () => {
    expect(getInvestedCash(ops())).toBe(100_000 - 10_000)
  })

  it('el efectivo cuenta en el valor total y en el reparto', () => {
    const p = getPortfolio([inv()], ops())
    expect(p.cash).toBe(30_400)
    expect(p.value).toBe(60_000 + 30_400)
    expect(p.allocation.map((a) => a.key)).toEqual(['etf', 'cash'])
  })
})

describe('migrateOperation', () => {
  it('convierte affectsBalance en source', () => {
    const { source: _s, tax: _t, ...old } = op({})
    expect(migrateOperation({ ...old, affectsBalance: false }).source).toBe('external')
    expect(migrateOperation({ ...old, affectsBalance: true }).source).toBe('available')
    expect('affectsBalance' in migrateOperation({ ...old, affectsBalance: true })).toBe(false)
  })
})

describe('historial de precios', () => {
  it('usa el precio apuntado más reciente hasta cada fecha', () => {
    const ops = [op({ date: '2026-01-10', quantity: 10, amount: 100_000 })]
    const prices = [
      { id: 'p1', investmentId: 'vwce', date: '2026-02-01', price: 11_000 },
      { id: 'p2', investmentId: 'vwce', date: '2026-03-01', price: 12_000 },
    ]
    expect(getPosition(inv(), ops, '2026-02-15', prices).value).toBe(110_000)
    expect(getPosition(inv(), ops, undefined, prices).value).toBe(120_000)
    const series = getValueSeries([inv()], ops, '2026-03-10', undefined, prices)
    expect(series.map((p) => p.value)).toEqual([100_000, 110_000, 120_000, 120_000])
  })
})

describe('rentabilidad anual (TIR)', () => {
  it('un 10 % en un año exacto es un 10 % anual', () => {
    const r = xirr([
      { date: '2025-01-01', amount: -100_000 },
      { date: '2026-01-01', amount: 110_000 },
    ])
    expect(r).toBeCloseTo(0.1, 3)
  })

  it('no da cifra con menos de un mes de datos', () => {
    expect(
      annualReturn(
        [op({ date: '2026-01-10', quantity: 1, amount: 10_000 })],
        11_000,
        '2026-01-20',
        {
          withCash: false,
        },
      ),
    ).toBeNull()
  })

  it('cuenta lo aportado cada mes', () => {
    const map = contributionsByMonth([
      op({ date: '2026-01-10', quantity: 1, amount: 10_000, fee: 100 }),
      op({ kind: 'sell', date: '2026-01-20', quantity: 1, amount: 3_000 }),
      op({ kind: 'deposit', investmentId: null, date: '2026-02-01', amount: 5_000 }),
      op({ date: '2026-02-02', quantity: 1, amount: 5_000, source: 'broker' }),
    ])
    expect(map.get('2026-01')).toBe(7_100)
    expect(map.get('2026-02')).toBe(5_000)
  })
})

describe('dividendos', () => {
  it('separa bruto, retención y neto por año', () => {
    const ops = [
      op({ kind: 'dividend', date: '2026-03-01', amount: 1_000, tax: 190 }),
      op({ kind: 'dividend', date: '2026-06-01', amount: 500, tax: 95, fee: 10 }),
      op({ kind: 'dividend', date: '2025-06-01', amount: 200 }),
    ]
    expect(dividendsByYear(ops)[0]).toEqual({
      year: '2026',
      gross: 1_500,
      tax: 285,
      fees: 10,
      net: 1_205,
      count: 2,
    })
    expect(getPosition(inv(), ops).dividends).toBe(1_405)
  })
})

describe('informe para la renta (FIFO)', () => {
  it('vende primero las participaciones más antiguas', () => {
    const ops = [
      op({ date: '2025-01-10', quantity: 10, amount: 100_000, fee: 1_000 }),
      op({ date: '2025-06-10', quantity: 10, amount: 150_000 }),
      op({ kind: 'sell', date: '2026-03-01', quantity: 15, amount: 210_000, fee: 500 }),
    ]
    const report = getTaxReport([inv()], ops, '2026')
    expect(report.sales).toHaveLength(1)
    // 10 a 10.100 c/u + 5 a 15.000 c/u = 176.000
    expect(report.sales[0]?.cost).toBe(176_000)
    expect(report.sales[0]?.gain).toBe(209_500 - 176_000)
    expect(getTaxReport([inv()], ops, '2025').sales).toHaveLength(0)
  })
})

describe('rebalanceo', () => {
  it('reparte la aportación para acercarse al objetivo sin vender', () => {
    const a = getPosition(inv({ targetShare: 80 }), [op({ quantity: 1, amount: 60_000 })])
    const b = getPosition(inv({ id: 'b', targetShare: 20 }), [
      op({ investmentId: 'b', quantity: 1, amount: 40_000 }),
    ])
    const rows = getRebalance([a, b], 50_000)
    // Total tras aportar: 150.000 → 120.000 / 30.000. A le faltan 60.000; B ya se pasa.
    expect(rows.map((r) => r.buy)).toEqual([50_000, 0])
  })
})

import { INITIAL_BALANCE_CATEGORY } from '@/features/transactions/categories'
import {
  getAffordability,
  getBalances,
  getExpensesByCategory,
  getFreeToSpend,
  getGoalProgress,
  getMonthlySeries,
  getMonthSummary,
  getSavedByGoal,
} from '@/lib/finance'
import {
  type Contribution,
  type Goal,
  type PlannedPurchase,
  type Transaction,
} from '@/types/models'

const tx = (p: Partial<Transaction> & Pick<Transaction, 'type' | 'amount'>): Transaction => ({
  id: crypto.randomUUID(),
  categoryId: 'other-expense',
  note: '',
  date: '2026-03-10',
  createdAt: '2026-03-10T10:00:00Z',
  ...p,
})

const contribution = (goalId: string, amount: number): Contribution => ({
  id: crypto.randomUUID(),
  goalId,
  amount,
  date: '2026-03-11',
  createdAt: '2026-03-11T10:00:00Z',
})

const goal = (p: Partial<Goal> = {}): Goal => ({
  id: 'g1',
  name: 'Portátil',
  icon: 'laptop',
  color: 'accent',
  target: 100000,
  deadline: null,
  createdAt: '2026-01-01T00:00:00Z',
  ...p,
})

const planned = (p: Partial<PlannedPurchase> = {}): PlannedPurchase => ({
  id: crypto.randomUUID(),
  name: 'Zapatillas',
  amount: 8000,
  categoryId: 'clothes',
  priority: 'want',
  date: null,
  goalId: null,
  status: 'pending',
  doneAt: null,
  createdAt: '2026-03-01T00:00:00Z',
  ...p,
})

describe('getBalances', () => {
  it('resta los gastos y lo apartado en objetivos del disponible', () => {
    const balances = getBalances({
      transactions: [
        tx({ type: 'income', amount: 100000 }),
        tx({ type: 'expense', amount: 25000 }),
      ],
      contributions: [contribution('g1', 30000), contribution('g1', -5000)],
    })
    expect(balances).toEqual({ total: 75000, saved: 25000, available: 50000 })
  })
})

describe('getMonthSummary', () => {
  it('no cuenta el saldo inicial como ingreso del mes', () => {
    const summary = getMonthSummary(
      [
        tx({ type: 'income', amount: 50000, categoryId: INITIAL_BALANCE_CATEGORY }),
        tx({ type: 'income', amount: 20000, categoryId: 'work' }),
        tx({ type: 'expense', amount: 5000 }),
        tx({ type: 'expense', amount: 9999, date: '2026-02-28' }),
      ],
      '2026-03',
    )
    expect(summary).toEqual({
      key: '2026-03',
      income: 20000,
      expense: 5000,
      net: 15000,
      savingsRate: 0.75,
    })
  })

  it('devuelve tasa de ahorro null sin ingresos', () => {
    expect(getMonthSummary([], '2026-03').savingsRate).toBeNull()
  })
})

describe('getMonthlySeries', () => {
  it('acumula el dinero total al final de cada mes', () => {
    const series = getMonthlySeries(
      [
        tx({ type: 'income', amount: 10000, date: '2026-01-05' }),
        tx({ type: 'expense', amount: 3000, date: '2026-02-05' }),
      ],
      ['2026-01', '2026-02', '2026-03'],
    )
    expect(series.map((p) => p.total)).toEqual([10000, 7000, 7000])
  })
})

describe('getExpensesByCategory', () => {
  it('ordena por importe y calcula la proporción', () => {
    const result = getExpensesByCategory(
      [
        tx({ type: 'expense', amount: 3000, categoryId: 'food' }),
        tx({ type: 'expense', amount: 1000, categoryId: 'leisure' }),
        tx({ type: 'expense', amount: 1000, categoryId: 'food', date: '2026-01-01' }),
      ],
      '2026-03',
    )
    expect(result).toEqual([
      { categoryId: 'food', amount: 3000, share: 0.75 },
      { categoryId: 'leisure', amount: 1000, share: 0.25 },
    ])
  })
})

describe('getGoalProgress', () => {
  const now = new Date(2026, 2, 15)

  it('calcula progreso, lo que falta y la aportación mensual', () => {
    const progress = getGoalProgress(goal({ deadline: '2026-07-01' }), 40000, now)
    expect(progress).toMatchObject({
      ratio: 0.4,
      remaining: 60000,
      completed: false,
      monthsLeft: 4,
      monthlyNeeded: 15000,
    })
  })

  it('marca como completado al llegar a la meta', () => {
    expect(getGoalProgress(goal(), 120000, now)).toMatchObject({
      ratio: 1,
      remaining: 0,
      completed: true,
    })
  })

  it('los objetivos sin meta no tienen progreso', () => {
    expect(getGoalProgress(goal({ target: null }), 5000, now).ratio).toBeNull()
  })
})

describe('getAffordability', () => {
  const saved = getSavedByGoal([contribution('g1', 5000)])

  it('usa primero el dinero del objetivo vinculado', () => {
    expect(getAffordability({ amount: 8000, goalId: 'g1' }, 2000, saved)).toEqual({
      coveredByGoal: 5000,
      fromAvailable: 3000,
      missing: 1000,
      affordable: false,
    })
  })

  it('es asequible si el disponible alcanza', () => {
    expect(getAffordability({ amount: 8000, goalId: null }, 10000, saved).affordable).toBe(true)
  })
})

describe('getFreeToSpend', () => {
  it('reserva solo las compras pendientes con fecha en los próximos 30 días', () => {
    const now = new Date(2026, 2, 1)
    const result = getFreeToSpend(
      {
        transactions: [tx({ type: 'income', amount: 50000 })],
        contributions: [],
        goals: [],
        planned: [
          planned({ amount: 8000, date: '2026-03-20' }),
          planned({ amount: 9000, date: '2026-06-01' }),
          planned({ amount: 7000, date: null }),
          planned({ amount: 6000, date: '2026-03-05', status: 'done' }),
        ],
      },
      30,
      now,
    )
    expect(result).toEqual({
      free: 42000,
      reserved: 8000,
      reservedFixed: 0,
      upcomingCount: 1,
      fixedCount: 0,
    })
  })
})

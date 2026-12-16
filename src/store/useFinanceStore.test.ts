import { useFinanceStore } from '@/store'

const store = () => useFinanceStore.getState()

beforeEach(() => {
  localStorage.clear()
  useFinanceStore.setState({
    profile: null,
    transactions: [],
    goals: [],
    contributions: [],
    planned: [],
  })
})

describe('useFinanceStore', () => {
  it('crea el saldo inicial al completar la bienvenida', () => {
    store().completeOnboarding({ name: ' Iván ', initialBalance: 50000 })
    expect(store().profile?.name).toBe('Iván')
    expect(store().transactions).toHaveLength(1)
    expect(store().transactions[0]).toMatchObject({
      type: 'income',
      amount: 50000,
      categoryId: 'initial-balance',
    })
  })

  it('no crea movimiento si el saldo inicial es 0', () => {
    store().completeOnboarding({ name: 'Iván', initialBalance: 0 })
    expect(store().transactions).toHaveLength(0)
  })

  it('al borrar un objetivo, su dinero vuelve al disponible y se desvinculan sus compras', () => {
    const goalId = store().addGoal({
      name: 'Viaje',
      icon: 'plane',
      color: 'accent',
      target: 50000,
      deadline: null,
    })
    store().addContribution(goalId, 10000)
    store().addPlanned({
      name: 'Billete',
      amount: 9000,
      categoryId: 'leisure',
      priority: 'want',
      date: null,
      goalId,
    })

    store().deleteGoal(goalId)

    expect(store().contributions).toHaveLength(0)
    expect(store().planned[0]?.goalId).toBeNull()
  })

  it('al completar una compra crea el gasto y usa el dinero del objetivo', () => {
    const goalId = store().addGoal({
      name: 'Móvil',
      icon: 'smartphone',
      color: 'accent',
      target: 30000,
      deadline: null,
    })
    store().addContribution(goalId, 20000)
    store().addPlanned({
      name: 'Móvil nuevo',
      amount: 30000,
      categoryId: 'other-expense',
      priority: 'need',
      date: null,
      goalId,
    })
    const id = store().planned[0]?.id ?? ''

    store().completePlanned(id, { amount: 32000, date: '2026-03-01' })

    expect(store().transactions.at(-1)).toMatchObject({
      type: 'expense',
      amount: 32000,
      note: 'Móvil nuevo',
    })
    expect(store().contributions.at(-1)).toMatchObject({ goalId, amount: -20000 })
    expect(store().planned[0]).toMatchObject({ status: 'done', doneAt: '2026-03-01' })
  })

  it('persiste los datos en localStorage', () => {
    store().completeOnboarding({ name: 'Iván', initialBalance: 100 })
    const saved = JSON.parse(localStorage.getItem('pfm-data') ?? '{}') as {
      state: { profile: { name: string } }
    }
    expect(saved.state.profile.name).toBe('Iván')
  })
})

describe('gastos recurrentes', () => {
  const input = {
    name: 'Gimnasio',
    amount: 2990,
    categoryId: 'health',
    frequency: 'monthly' as const,
    anchorDate: '2026-01-18',
    reminderDays: 1 as const,
    autoAdd: true,
  }

  beforeEach(() => {
    // "Hoy" es el 10 de enero de 2026: el primer cobro (día 18) aún no ha llegado.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 0, 10, 12))
    useFinanceStore.setState({ recurring: [], transactions: [] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('apunta los cobros que han llegado una sola vez, aunque se procese dos veces', () => {
    const id = store().addRecurring(input)
    store().processRecurring('2026-03-20')
    const again = store().processRecurring('2026-03-20')
    const charges = store().transactions.filter((t) => t.recurringId === id)
    expect(charges.map((t) => t.date)).toEqual(['2026-01-18', '2026-02-18', '2026-03-18'])
    expect(again).toEqual([])
    expect(store().recurring[0]?.lastProcessed).toBe('2026-03-18')
  })

  it('si no se apunta solo, espera a que se confirme u omita', () => {
    const id = store().addRecurring({ ...input, autoAdd: false })
    expect(store().processRecurring('2026-01-20')).toEqual([])
    store().confirmCharge(id, '2026-01-18', 3500)
    expect(store().transactions[0]).toMatchObject({ amount: 3500, recurringId: id })
    store().skipCharge(id, '2026-02-18')
    expect(store().recurring[0]?.lastProcessed).toBe('2026-02-18')
  })

  it('al eliminarlo, los cobros apuntados se quedan sin vínculo', () => {
    const id = store().addRecurring(input)
    store().processRecurring('2026-01-18')
    store().deleteRecurring(id)
    expect(store().recurring).toHaveLength(0)
    expect(store().transactions[0]?.recurringId).toBeNull()
  })

  it('al reanudar no apunta lo del tiempo en pausa', () => {
    const id = store().addRecurring({ ...input, anchorDate: '2099-01-01' })
    store().pauseRecurring(id)
    store().resumeRecurring(id)
    expect(store().recurring[0]?.pausedAt).toBeNull()
    expect(store().recurring[0]?.lastProcessed).not.toBeNull()
  })
})

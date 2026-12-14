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

import { emptyData } from '@/store'
import { type FinanceData, type Goal, type Transaction } from '@/types/models'

import { diffData, hasContent, isEmpty, mergeGuestData, sameData } from './diff'

const tx = (id: string, amount = 1000): Transaction => ({
  id,
  type: 'expense',
  amount,
  categoryId: 'food',
  note: '',
  date: '2026-12-01',
  createdAt: '2026-12-01T10:00:00.000Z',
})

const goal = (id: string): Goal => ({
  id,
  name: 'Viaje',
  icon: 'plane',
  color: 'accent',
  target: 50000,
  deadline: null,
  createdAt: '2026-12-01T10:00:00.000Z',
})

const data = (patch: Partial<FinanceData> = {}): FinanceData => ({ ...emptyData, ...patch })
const profile = { name: 'Iván', createdAt: '2026-12-01T10:00:00.000Z' }

describe('diffData', () => {
  it('no hay nada que enviar si no cambia nada', () => {
    const state = data({ profile, transactions: [tx('a')] })
    expect(isEmpty(diffData(state, structuredClone(state)))).toBe(true)
  })

  it('detecta altas, cambios y bajas', () => {
    const before = data({ transactions: [tx('a'), tx('b'), tx('c')] })
    const after = data({ transactions: [tx('a'), tx('b', 2500), tx('d')] })
    const ops = diffData(before, after)
    expect(ops.upserts.transactions.map((t) => t.id)).toEqual(['b', 'd'])
    expect(ops.deletes.transactions).toEqual(['c'])
  })

  it('el perfil se envía al crearlo o al cambiar el tema', () => {
    expect(diffData(data(), data({ profile })).profileChanged).toBe(true)
    const withProfile = data({ profile })
    const darker = data({ profile, settings: { theme: 'dark' } })
    expect(diffData(withProfile, darker).profileChanged).toBe(true)
  })

  it('al borrar todos los datos se borra el perfil', () => {
    const ops = diffData(data({ profile, goals: [goal('g')] }), data())
    expect(ops.profileDeleted).toBe(true)
    expect(ops.deletes.goals).toEqual(['g'])
  })
})

describe('mergeGuestData', () => {
  it('sube lo del navegador sin duplicar lo que ya está en la cuenta', () => {
    const remote = data({ transactions: [tx('a', 1)] })
    const local = data({ profile, transactions: [tx('a', 999), tx('b')], goals: [goal('g')] })
    const merged = mergeGuestData(remote, local)
    expect(merged.transactions.map((t) => [t.id, t.amount])).toEqual([
      ['a', 1],
      ['b', 1000],
    ])
    expect(merged.goals).toHaveLength(1)
    expect(merged.profile).toEqual(profile)
  })

  it('si la cuenta ya tiene perfil, manda el de la cuenta', () => {
    const remoteProfile = { name: 'Cuenta', createdAt: '2026-01-01T00:00:00.000Z' }
    const merged = mergeGuestData(
      data({ profile: remoteProfile, settings: { theme: 'dark' } }),
      data({ profile, settings: { theme: 'light' } }),
    )
    expect(merged.profile).toEqual(remoteProfile)
    expect(merged.settings.theme).toBe('dark')
  })
})

describe('utilidades', () => {
  it('hasContent y sameData', () => {
    expect(hasContent(data())).toBe(false)
    expect(hasContent(data({ goals: [goal('g')] }))).toBe(true)
    expect(sameData(data({ goals: [goal('g')] }), data({ goals: [goal('g')] }))).toBe(true)
    expect(sameData(data({ goals: [goal('g')] }), data())).toBe(false)
  })
})

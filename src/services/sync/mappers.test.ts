import { type Contribution, type PlannedPurchase, type Transaction } from '@/types/models'

import {
  contributionToRow,
  plannedToRow,
  rowToContribution,
  rowToPlanned,
  rowToProfile,
  rowToTransaction,
  transactionToRow,
} from './mappers'

const withTimestamps = <T extends object>(row: T) => ({ ...row, updated_at: '' })

describe('mappers', () => {
  it('un movimiento ida y vuelta queda igual', () => {
    const t: Transaction = {
      id: '0b8f6a52-7d1c-4b0e-9a55-2f3c1d9e7a10',
      type: 'income',
      amount: 125050,
      categoryId: 'work',
      note: 'Clases',
      date: '2026-12-05',
      createdAt: '2026-12-05T09:30:00.000Z',
    }
    const row = withTimestamps(transactionToRow(t, 'user-1'))
    expect(row.user_id).toBe('user-1')
    expect(rowToTransaction(row)).toEqual(t)
  })

  it('normaliza las fechas de Supabase al formato de la app', () => {
    const c: Contribution = {
      id: 'c',
      goalId: 'g',
      amount: -500,
      date: '2026-12-01',
      createdAt: 'x',
    }
    const row = {
      ...contributionToRow(c, 'u'),
      created_at: '2026-12-01T10:00:00+00:00',
      updated_at: '',
    }
    expect(rowToContribution(row).createdAt).toBe('2026-12-01T10:00:00.000Z')
  })

  it('las compras conservan objetivo, estado y fechas opcionales', () => {
    const p: PlannedPurchase = {
      id: 'p',
      name: 'Portátil',
      amount: 90000,
      categoryId: 'education',
      priority: 'need',
      date: null,
      goalId: 'g',
      status: 'done',
      doneAt: '2026-12-10',
      createdAt: '2026-12-01T10:00:00.000Z',
    }
    expect(rowToPlanned(withTimestamps(plannedToRow(p, 'u')))).toEqual(p)
  })

  it('un tema desconocido se interpreta como automático', () => {
    const { theme } = rowToProfile({
      user_id: 'u',
      name: 'Iván',
      theme: 'raro',
      created_at: '2026-12-01T10:00:00.000Z',
      updated_at: '',
    })
    expect(theme).toBe('system')
  })
})

describe('mappers de gastos recurrentes', () => {
  it('ida y vuelta, y el vínculo de los movimientos', async () => {
    const { recurringToRow, rowToRecurring } = await import('./mappers')
    const r = {
      id: 'r',
      name: 'Spotify',
      amount: 1099,
      categoryId: 'subscriptions',
      frequency: 'monthly' as const,
      anchorDate: '2026-12-20',
      reminderDays: 1 as const,
      autoAdd: true,
      pausedAt: null,
      lastProcessed: '2026-11-20',
      createdAt: '2026-11-01T10:00:00.000Z',
    }
    expect(rowToRecurring({ ...recurringToRow(r, 'u'), updated_at: '' })).toEqual(r)
    const t: Transaction = {
      id: 't',
      type: 'expense',
      amount: 1099,
      categoryId: 'subscriptions',
      note: 'Spotify',
      date: '2026-11-20',
      createdAt: '2026-11-20T08:00:00.000Z',
      recurringId: 'r',
    }
    expect(rowToTransaction({ ...transactionToRow(t, 'u'), updated_at: '' })).toEqual(t)
  })
})

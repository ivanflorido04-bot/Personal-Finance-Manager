import {
  chargeId,
  dueOccurrences,
  getReminders,
  monthlyEquivalent,
  nextCharge,
  nextOccurrenceFrom,
  occurrence,
  occurrencesBetween,
  ruleShort,
  upcomingCharges,
  yearlyTotal,
} from '@/lib/recurring'
import { type RecurringExpense } from '@/types/models'

const rec = (patch: Partial<RecurringExpense> = {}): RecurringExpense => ({
  id: 'r1',
  name: 'Spotify',
  amount: 1099,
  categoryId: 'subscriptions',
  frequency: 'monthly',
  anchorDate: '2026-01-20',
  reminderDays: 1,
  autoAdd: true,
  pausedAt: null,
  lastProcessed: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...patch,
})

describe('fechas de cobro', () => {
  it('mensual: el mismo día de cada mes', () => {
    expect([0, 1, 2].map((i) => occurrence(rec(), i))).toEqual([
      '2026-01-20',
      '2026-02-20',
      '2026-03-20',
    ])
  })

  it('mensual el día 31: último día en los meses cortos, y vuelve al 31', () => {
    const r = rec({ anchorDate: '2026-01-31' })
    expect([0, 1, 2, 3].map((i) => occurrence(r, i))).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ])
  })

  it('semanal y anual', () => {
    expect(occurrence(rec({ frequency: 'weekly' }), 2)).toBe('2026-02-03')
    expect(occurrence(rec({ frequency: 'yearly', anchorDate: '2024-02-29' }), 1)).toBe('2025-02-28')
  })

  it('siguiente cobro a partir de una fecha', () => {
    expect(nextOccurrenceFrom(rec(), '2026-05-21')).toBe('2026-06-20')
    expect(nextOccurrenceFrom(rec(), '2026-05-20')).toBe('2026-05-20')
    expect(nextOccurrenceFrom(rec(), '2025-12-01')).toBe('2026-01-20')
  })

  it('cobros entre dos fechas', () => {
    expect(occurrencesBetween(rec(), '2026-01-20', '2026-04-20')).toEqual([
      '2026-02-20',
      '2026-03-20',
      '2026-04-20',
    ])
    expect(occurrencesBetween(rec(), null, '2026-01-19')).toEqual([])
  })
})

describe('estado de un gasto recurrente', () => {
  it('cobros pendientes desde el último apuntado', () => {
    expect(dueOccurrences(rec({ lastProcessed: '2026-02-20' }), '2026-04-01')).toEqual([
      '2026-03-20',
    ])
    expect(dueOccurrences(rec({ pausedAt: '2026-02-01' }), '2026-04-01')).toEqual([])
  })

  it('próximo cobro: hoy si aún no se ha apuntado; si no, el siguiente', () => {
    expect(nextCharge(rec({ lastProcessed: '2026-02-20' }), '2026-03-20')).toBe('2026-03-20')
    expect(nextCharge(rec({ lastProcessed: '2026-03-20' }), '2026-03-20')).toBe('2026-04-20')
    expect(nextCharge(rec({ pausedAt: '2026-03-01' }), '2026-03-20')).toBeNull()
  })

  it('avisa dentro del margen elegido', () => {
    const today = '2026-03-19'
    expect(getReminders([rec({ lastProcessed: '2026-02-20' })], today)).toHaveLength(1)
    expect(getReminders([rec({ reminderDays: 0, lastProcessed: '2026-02-20' })], today)).toEqual([])
    expect(getReminders([rec({ lastProcessed: '2026-02-20' })], '2026-03-15')).toEqual([])
  })

  it('cobros de los próximos días', () => {
    const charges = upcomingCharges(
      [
        rec({ lastProcessed: '2026-02-20' }),
        rec({ id: 'r2', frequency: 'weekly', anchorDate: '2026-03-02' }),
      ],
      '2026-03-10',
      14,
    )
    expect(charges.map((c) => `${c.recurring.id}:${c.date}`)).toEqual([
      'r1:2026-03-20',
      'r2:2026-03-16',
      'r2:2026-03-23',
    ])
  })
})

describe('importes y textos', () => {
  it('equivalente mensual y total anual', () => {
    expect(monthlyEquivalent(rec({ frequency: 'yearly', amount: 5900 }))).toBe(492)
    expect(monthlyEquivalent(rec({ frequency: 'weekly', amount: 1200 }))).toBe(5200)
    expect(yearlyTotal(rec())).toBe(13188)
  })

  it('describe la regla', () => {
    expect(ruleShort(rec())).toBe('Mensual · día 20')
    expect(ruleShort(rec({ frequency: 'weekly', anchorDate: '2026-03-02' }))).toBe(
      'Semanal · los lunes',
    )
    expect(ruleShort(rec({ frequency: 'yearly', anchorDate: '2026-03-03' }))).toBe(
      'Anual · 3 de marzo',
    )
  })

  it('el identificador de cada cobro es fijo y con formato UUID', () => {
    expect(chargeId('r1', '2026-03-20')).toBe(chargeId('r1', '2026-03-20'))
    expect(chargeId('r1', '2026-03-20')).not.toBe(chargeId('r1', '2026-04-20'))
    expect(chargeId('r1', '2026-03-20')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/,
    )
  })
})

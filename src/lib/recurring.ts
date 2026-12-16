import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  differenceInCalendarWeeks,
  differenceInCalendarYears,
  format,
  getDaysInMonth,
  parseISO,
} from 'date-fns'
import { es } from 'date-fns/locale'

import { toISODate, type ISODate } from '@/lib/dates'
import { type Cents } from '@/lib/money'
import { type RecurringExpense, type RecurringFrequency } from '@/types/models'

/*
 * Fechas de cobro de un gasto recurrente.
 * Se cuentan desde `anchorDate`: semanal = cada 7 días; mensual = el mismo día de cada mes
 * (el 31 pasa al último día en los meses cortos); anual = el mismo día cada año.
 */

type Schedule = Pick<RecurringExpense, 'frequency' | 'anchorDate'>

const MAX_STEPS = 500

/** Fecha del cobro número `index` (0 = el primero). */
export function occurrence({ frequency, anchorDate }: Schedule, index: number): ISODate {
  const anchor = parseISO(anchorDate)
  if (frequency === 'weekly') return toISODate(addWeeks(anchor, index))
  const base = frequency === 'monthly' ? addMonths(anchor, index) : addYears(anchor, index)
  // addMonths ya recorta el 31 a fin de mes; se recoloca el día por si el ancla era un día recortado.
  const day = Math.min(anchor.getDate(), getDaysInMonth(base))
  return toISODate(new Date(base.getFullYear(), base.getMonth(), day))
}

function stepsBetween(frequency: RecurringFrequency, from: Date, to: Date) {
  if (frequency === 'weekly') return differenceInCalendarWeeks(to, from)
  if (frequency === 'monthly') return differenceInCalendarMonths(to, from)
  return differenceInCalendarYears(to, from)
}

/** Primer cobro en `date` o después. */
export function nextOccurrenceFrom(schedule: Schedule, date: ISODate): ISODate {
  if (date <= schedule.anchorDate) return schedule.anchorDate
  let index = Math.max(
    0,
    stepsBetween(schedule.frequency, parseISO(schedule.anchorDate), parseISO(date)) - 1,
  )
  for (let i = 0; i < MAX_STEPS; i++, index++) {
    const candidate = occurrence(schedule, index)
    if (candidate >= date) return candidate
  }
  return occurrence(schedule, index)
}

/** Cobros con fecha en (after, until], en orden. `after` null = desde el primero. */
export function occurrencesBetween(
  schedule: Schedule,
  after: ISODate | null,
  until: ISODate,
): ISODate[] {
  const dates: ISODate[] = []
  let date = after === null ? schedule.anchorDate : nextOccurrenceFrom(schedule, dayAfter(after))
  for (let i = 0; date <= until && i < MAX_STEPS; i++) {
    dates.push(date)
    date = nextOccurrenceFrom(schedule, dayAfter(date))
  }
  return dates
}

export function dayAfter(date: ISODate) {
  return toISODate(addDays(parseISO(date), 1))
}

export function dayBefore(date: ISODate) {
  return toISODate(addDays(parseISO(date), -1))
}

const isActive = (r: RecurringExpense) => r.pausedAt === null

/** Cobros que ya han llegado y aún no se han apuntado ni omitido. */
export function dueOccurrences(r: RecurringExpense, today: ISODate): ISODate[] {
  if (!isActive(r)) return []
  return occurrencesBetween(r, r.lastProcessed, today)
}

/** Próximo cobro pendiente (hoy o más adelante). null si está en pausa. */
export function nextCharge(r: RecurringExpense, today: ISODate): ISODate | null {
  if (!isActive(r)) return null
  const from = r.lastProcessed && r.lastProcessed >= today ? dayAfter(r.lastProcessed) : today
  return nextOccurrenceFrom(r, from)
}

export function daysFrom(today: ISODate, date: ISODate) {
  return differenceInCalendarDays(parseISO(date), parseISO(today))
}

/** Cuánto supone al mes (las semanales y anuales, prorrateadas). */
export function monthlyEquivalent(r: Pick<RecurringExpense, 'amount' | 'frequency'>): Cents {
  if (r.frequency === 'weekly') return Math.round((r.amount * 52) / 12)
  if (r.frequency === 'yearly') return Math.round(r.amount / 12)
  return r.amount
}

export function yearlyTotal(r: Pick<RecurringExpense, 'amount' | 'frequency'>): Cents {
  if (r.frequency === 'weekly') return r.amount * 52
  if (r.frequency === 'monthly') return r.amount * 12
  return r.amount
}

/** Recordatorios que tocan hoy: cobros dentro del margen de aviso de cada gasto. */
export function getReminders(recurring: readonly RecurringExpense[], today: ISODate) {
  return recurring
    .flatMap((r) => {
      if (r.reminderDays === 0) return []
      const date = nextCharge(r, today)
      if (!date) return []
      const days = daysFrom(today, date)
      return days >= 0 && days <= r.reminderDays ? [{ recurring: r, date, days }] : []
    })
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** Cobros de los próximos `days` días que aún no se han apuntado. */
export function upcomingCharges(
  recurring: readonly RecurringExpense[],
  today: ISODate,
  days: number,
) {
  const until = toISODate(addDays(parseISO(today), days))
  return recurring.flatMap((r) => {
    if (!isActive(r)) return []
    const after = r.lastProcessed && r.lastProcessed >= today ? r.lastProcessed : dayBefore(today)
    return occurrencesBetween(r, after, until).map((date) => ({ recurring: r, date }))
  })
}

const weekday = (date: ISODate) => format(parseISO(date), 'EEEE', { locale: es })
const dayMonth = (date: ISODate) => format(parseISO(date), "d 'de' MMMM", { locale: es })

/** "Mensual · día 20", "Semanal · los lunes", "Anual · 3 de marzo". */
export function ruleShort(r: Schedule) {
  if (r.frequency === 'weekly') return `Semanal · los ${weekday(r.anchorDate)}`
  if (r.frequency === 'monthly') return `Mensual · día ${parseISO(r.anchorDate).getDate()}`
  return `Anual · ${dayMonth(r.anchorDate)}`
}

/** "Se repetirá el día 20 de cada mes", etc. */
export function ruleSentence(r: Schedule) {
  if (r.frequency === 'weekly') return `cada ${weekday(r.anchorDate)}`
  if (r.frequency === 'monthly') return `el día ${parseISO(r.anchorDate).getDate()} de cada mes`
  return `cada ${dayMonth(r.anchorDate)}`
}

export const periodSuffix: Record<RecurringFrequency, string> = {
  weekly: '/semana',
  monthly: '/mes',
  yearly: '/año',
}

/**
 * Identificador fijo para el movimiento de un cobro concreto. Así, si dos dispositivos
 * apuntan el mismo cobro a la vez, no se duplica: los dos escriben la misma fila.
 */
export function chargeId(recurringId: string, date: ISODate) {
  const input = `${recurringId}:${date}`
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  let h3 = 0x9e3779b9
  let h4 = 0x85ebca6b
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193)
    h2 = Math.imul(h2 ^ c, 0x5bd1e995)
    h3 = Math.imul(h3 ^ c, 0x27d4eb2d)
    h4 = Math.imul(h4 ^ c, 0x165667b1)
  }
  const hex = [h1, h2, h3, h4].map((h) => (h >>> 0).toString(16).padStart(8, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

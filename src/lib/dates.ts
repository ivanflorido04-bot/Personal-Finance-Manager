import {
  addDays,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  format,
  isThisYear,
  isToday,
  isYesterday,
  isTomorrow,
  parseISO,
  startOfMonth,
} from 'date-fns'
import { es } from 'date-fns/locale'

/** Fechas de calendario en formato ISO 'yyyy-MM-dd' (sin hora ni zona horaria). */
export type ISODate = string

export function toISODate(date: Date): ISODate {
  return format(date, 'yyyy-MM-dd')
}

export function today(): ISODate {
  return toISODate(new Date())
}

export function parseDate(date: ISODate) {
  return parseISO(date)
}

export function monthKey(date: ISODate) {
  return date.slice(0, 7)
}

export function formatDayHeading(date: ISODate) {
  const d = parseISO(date)
  if (isToday(d)) return 'Hoy'
  if (isYesterday(d)) return 'Ayer'
  if (isTomorrow(d)) return 'Mañana'
  return capitalize(
    format(d, isThisYear(d) ? "EEEE, d 'de' MMMM" : "d 'de' MMMM 'de' yyyy", { locale: es }),
  )
}

export function formatShortDate(date: ISODate) {
  const d = parseISO(date)
  if (isToday(d)) return 'Hoy'
  if (isYesterday(d)) return 'Ayer'
  if (isTomorrow(d)) return 'Mañana'
  return format(d, isThisYear(d) ? 'd MMM' : 'd MMM yyyy', { locale: es })
}

export function formatMonth(key: string, style: 'long' | 'short' = 'long') {
  const d = parseISO(`${key}-01`)
  return capitalize(format(d, style === 'long' ? 'MMMM yyyy' : 'MMM', { locale: es })).replace(
    '.',
    '',
  )
}

export function daysUntil(date: ISODate, from: Date = new Date()) {
  return differenceInCalendarDays(parseISO(date), from)
}

export function monthsUntil(date: ISODate, from: Date = new Date()) {
  return differenceInCalendarMonths(parseISO(date), from)
}

export function isWithinNextDays(date: ISODate, days: number, from: Date = new Date()) {
  const diff = differenceInCalendarDays(parseISO(date), from)
  return diff <= days
}

/** Claves 'yyyy-MM' de los últimos `count` meses, terminando en el actual. */
export function lastMonthKeys(count: number, from: Date = new Date()) {
  const keys: string[] = []
  const start = startOfMonth(from)
  for (let i = count - 1; i >= 0; i--) {
    keys.push(format(new Date(start.getFullYear(), start.getMonth() - i, 1), 'yyyy-MM'))
  }
  return keys
}

export function addDaysISO(date: ISODate, days: number) {
  return toISODate(addDays(parseISO(date), days))
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

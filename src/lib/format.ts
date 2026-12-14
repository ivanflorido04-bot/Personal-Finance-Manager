export { formatMoney, formatMoneyCompact, splitMoney } from './money'
export { formatDayHeading, formatMonth, formatShortDate } from './dates'

export function formatPercent(value: number, fractionDigits = 0) {
  return new Intl.NumberFormat('es-ES', {
    style: 'percent',
    maximumFractionDigits: fractionDigits,
  }).format(value)
}

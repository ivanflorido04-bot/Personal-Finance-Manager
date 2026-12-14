/**
 * Todo el dinero se guarda en céntimos (enteros) para evitar errores de redondeo.
 * 12,50 € → 1250
 */
export type Cents = number

const LOCALE = 'es-ES'
const CURRENCY = 'EUR'

const formatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  useGrouping: 'always',
})

const compactFormatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  notation: 'compact',
  maximumFractionDigits: 1,
})

export function formatMoney(cents: Cents, options: { sign?: boolean } = {}) {
  const value = formatter.format(Math.abs(cents) / 100)
  if (cents < 0) return `−${value}`
  if (options.sign && cents > 0) return `+${value}`
  return value
}

export function formatMoneyCompact(cents: Cents) {
  return compactFormatter.format(cents / 100)
}

/** Divide un importe en parte entera y decimales, para mostrar los céntimos más pequeños. */
export function splitMoney(cents: Cents) {
  const parts = formatter.formatToParts(Math.abs(cents) / 100)
  let main = ''
  let decimals = ''
  let afterDecimal = false
  for (const part of parts) {
    if (part.type === 'decimal') {
      afterDecimal = true
      decimals += part.value
    } else if (part.type === 'fraction') {
      decimals += part.value
    } else if (part.type === 'literal' && afterDecimal) {
      decimals += part.value
    } else if (part.type === 'currency') {
      decimals += part.value
    } else {
      main += part.value
    }
  }
  return { negative: cents < 0, main: main.trim(), decimals }
}

/**
 * Convierte lo que escribe el usuario ("12,5", "1.250,99", "3") a céntimos.
 * Devuelve null si no es un importe válido.
 */
export function parseMoney(input: string): Cents | null {
  const raw = input.trim().replace(/\s|€/g, '')
  if (raw === '') return null

  let normalized = raw
  if (raw.includes(',')) {
    // Formato español: el punto separa miles y la coma los decimales.
    normalized = raw.replace(/\./g, '').replace(',', '.')
  } else if ((raw.match(/\./g) ?? []).length > 1 || /^\d{1,3}\.\d{3}$/.test(raw)) {
    normalized = raw.replace(/\./g, '')
  }

  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null
  const cents = Math.round(Number(normalized) * 100)
  return Number.isSafeInteger(cents) ? cents : null
}

/** Para rellenar un campo de texto con un importe existente. */
export function centsToInput(cents: Cents) {
  const euros = Math.floor(cents / 100)
  const rest = cents % 100
  return rest === 0 ? String(euros) : `${euros},${String(rest).padStart(2, '0')}`
}

export const MAX_AMOUNT: Cents = 100_000_000_00

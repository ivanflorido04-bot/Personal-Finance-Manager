import { z } from 'zod'

import { MAX_AMOUNT, parseMoney } from '@/lib/money'

/** Campo de importe: texto que escribe el usuario → céntimos (> 0). */
export const amountSchema = z.string().transform((value, ctx) => {
  const cents = parseMoney(value)
  if (cents === null || cents <= 0) {
    ctx.addIssue({ code: 'custom', message: 'Introduce un importe mayor que 0' })
    return z.NEVER
  }
  if (cents > MAX_AMOUNT) {
    ctx.addIssue({ code: 'custom', message: 'El importe es demasiado alto' })
    return z.NEVER
  }
  return cents
})

/** Igual que amountSchema pero admite vacío (→ null). */
export const optionalAmountSchema = z.string().transform((value, ctx) => {
  if (value.trim() === '') return null
  const cents = parseMoney(value)
  if (cents === null || cents <= 0) {
    ctx.addIssue({ code: 'custom', message: 'Introduce un importe válido o déjalo vacío' })
    return z.NEVER
  }
  return cents
})

export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha')

export const optionalDateSchema = z
  .string()
  .transform((v) => (v === '' ? null : v))
  .pipe(dateSchema.nullable())

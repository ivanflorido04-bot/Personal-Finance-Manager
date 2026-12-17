import { z } from 'zod'

import { type FinanceData } from '@/types/models'

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const cents = z.number().int()
const color = z.enum([
  'accent',
  'green',
  'red',
  'orange',
  'yellow',
  'teal',
  'mint',
  'indigo',
  'purple',
  'pink',
  'brown',
  'gray',
])

/** Valida una copia de seguridad antes de importarla. */
export const financeDataSchema = z.object({
  profile: z.object({ name: z.string(), createdAt: z.string() }).nullable(),
  transactions: z.array(
    z.object({
      id: z.string(),
      type: z.enum(['income', 'expense']),
      amount: cents.nonnegative(),
      categoryId: z.string(),
      note: z.string(),
      date: isoDate,
      createdAt: z.string(),
      recurringId: z.string().nullable().optional(),
    }),
  ),
  goals: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      icon: z.string(),
      color,
      target: cents.positive().nullable(),
      deadline: isoDate.nullable(),
      createdAt: z.string(),
    }),
  ),
  contributions: z.array(
    z.object({
      id: z.string(),
      goalId: z.string(),
      amount: cents,
      date: isoDate,
      createdAt: z.string(),
    }),
  ),
  planned: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      amount: cents.nonnegative(),
      categoryId: z.string(),
      priority: z.enum(['need', 'want']),
      date: isoDate.nullable(),
      goalId: z.string().nullable(),
      status: z.enum(['pending', 'done']),
      doneAt: isoDate.nullable(),
      createdAt: z.string(),
    }),
  ),
  recurring: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        amount: cents.positive(),
        categoryId: z.string(),
        frequency: z.enum(['weekly', 'monthly', 'yearly']),
        anchorDate: isoDate,
        reminderDays: z.union([z.literal(0), z.literal(1), z.literal(3)]),
        autoAdd: z.boolean(),
        pausedAt: isoDate.nullable(),
        lastProcessed: isoDate.nullable(),
        createdAt: z.string(),
      }),
    )
    .default([]),
  investments: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        symbol: z.string(),
        type: z.enum(['etf', 'stock', 'fund', 'crypto']),
        price: cents.nonnegative().nullable(),
        priceDate: isoDate.nullable(),
        createdAt: z.string(),
      }),
    )
    .default([]),
  operations: z
    .array(
      z.object({
        id: z.string(),
        investmentId: z.string(),
        kind: z.enum(['buy', 'sell', 'dividend']),
        date: isoDate,
        quantity: z.number().nonnegative(),
        amount: cents.nonnegative(),
        fee: cents.nonnegative(),
        affectsBalance: z.boolean(),
        note: z.string(),
        createdAt: z.string(),
      }),
    )
    .default([]),
  settings: z.object({ theme: z.enum(['system', 'light', 'dark']) }),
}) satisfies z.ZodType<FinanceData>

export const backupSchema = z.object({
  app: z.literal('personal-finance-manager'),
  version: z.number().int(),
  exportedAt: z.string(),
  data: financeDataSchema,
})

import { z } from 'zod'

import { migrateInvestment, migrateOperation } from '@/lib/portfolio'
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
      z
        .object({
          id: z.string(),
          name: z.string(),
          symbol: z.string(),
          type: z.enum(['etf', 'stock', 'fund', 'crypto']),
          price: cents.nonnegative().nullable(),
          priceDate: isoDate.nullable(),
          isin: z.string().optional(),
          broker: z.string().optional(),
          exchange: z.string().optional(),
          sector: z.string().optional(),
          country: z.string().optional(),
          notes: z.string().optional(),
          targetShare: z.number().min(0).max(100).nullable().optional(),
          createdAt: z.string(),
        })
        .transform(migrateInvestment),
    )
    .default([]),
  operations: z
    .array(
      z
        .object({
          id: z.string(),
          investmentId: z.string().nullable(),
          kind: z.enum(['buy', 'sell', 'dividend', 'deposit', 'withdrawal']),
          date: isoDate,
          quantity: z.number().nonnegative(),
          amount: cents.nonnegative(),
          fee: cents.nonnegative(),
          source: z.enum(['available', 'broker', 'external']).optional(),
          // Copias anteriores a la v4.
          affectsBalance: z.boolean().optional(),
          tax: cents.nonnegative().optional(),
          note: z.string(),
          createdAt: z.string(),
        })
        .transform(migrateOperation),
    )
    .default([]),
  prices: z
    .array(
      z.object({
        id: z.string(),
        investmentId: z.string(),
        date: isoDate,
        price: cents.nonnegative(),
      }),
    )
    .default([]),
  plans: z
    .array(
      z.object({
        id: z.string(),
        investmentId: z.string(),
        amount: cents.positive(),
        frequency: z.enum(['weekly', 'monthly', 'yearly']),
        anchorDate: isoDate,
        lastProcessed: isoDate.nullable(),
        pausedAt: isoDate.nullable(),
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

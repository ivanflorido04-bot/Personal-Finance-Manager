import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { INITIAL_BALANCE_CATEGORY } from '@/features/transactions/categories'
import { today, type ISODate } from '@/lib/dates'
import { getSavedByGoal } from '@/lib/finance'
import { createId } from '@/lib/id'
import { migrateInvestment, migrateOperation } from '@/lib/portfolio'
import { chargeId, dayBefore, dueOccurrences } from '@/lib/recurring'
import { type Cents } from '@/lib/money'
import {
  type FinanceData,
  type Goal,
  type Investment,
  type InvestmentOperation,
  type InvestmentPlan,
  type PlannedPurchase,
  type RecurringExpense,
  type ThemePreference,
  type Transaction,
} from '@/types/models'

export const STORAGE_KEY = 'pfm-data'
export const STORAGE_VERSION = 5

export type TransactionInput = Omit<Transaction, 'id' | 'createdAt'>
export type GoalInput = Omit<Goal, 'id' | 'createdAt'>
export type PlannedInput = Omit<PlannedPurchase, 'id' | 'createdAt' | 'status' | 'doneAt'>
export type InvestmentInput = Omit<Investment, 'id' | 'createdAt' | 'price' | 'priceDate'>
/** Al crearla basta con nombre, ticker y tipo; la ficha se rellena después. */
export type NewInvestmentInput = Pick<Investment, 'name' | 'symbol' | 'type'> &
  Partial<InvestmentInput>
export type PlanInput = Omit<InvestmentPlan, 'id' | 'createdAt' | 'lastProcessed' | 'pausedAt'>
export type OperationInput = Omit<InvestmentOperation, 'id' | 'createdAt'>
export type RecurringInput = Omit<
  RecurringExpense,
  'id' | 'createdAt' | 'pausedAt' | 'lastProcessed'
>

interface Actions {
  completeOnboarding: (input: { name: string; initialBalance: Cents }) => void
  updateProfile: (input: { name: string }) => void
  setTheme: (theme: ThemePreference) => void

  addTransaction: (input: TransactionInput) => void
  updateTransaction: (id: string, input: TransactionInput) => void
  deleteTransaction: (id: string) => void

  addGoal: (input: GoalInput) => string
  updateGoal: (id: string, input: GoalInput) => void
  deleteGoal: (id: string) => void
  /** Positivo = apartar dinero; negativo = retirarlo. */
  addContribution: (goalId: string, amount: Cents, date?: ISODate) => void
  deleteContribution: (id: string) => void

  addPlanned: (input: PlannedInput) => void
  updatePlanned: (id: string, input: PlannedInput) => void
  deletePlanned: (id: string) => void
  /** Crea el gasto real y, si la compra está vinculada a un objetivo, usa ese dinero. */
  completePlanned: (id: string, input: { amount: Cents; date: ISODate }) => void

  addRecurring: (input: RecurringInput) => string
  /** Al cambiar el primer cobro, empieza a contar desde la nueva fecha. */
  updateRecurring: (id: string, input: RecurringInput) => void
  /** Los cobros ya apuntados se quedan en Movimientos, sin vínculo. */
  deleteRecurring: (id: string) => void
  pauseRecurring: (id: string) => void
  /** Reanuda sin apuntar los cobros del tiempo en pausa. */
  resumeRecurring: (id: string) => void
  /** Apunta los cobros automáticos que ya han llegado. Devuelve los movimientos creados. */
  processRecurring: (today?: ISODate) => Transaction[]
  /** Apunta un cobro pendiente de confirmar (con el importe real) u omítelo. */
  confirmCharge: (id: string, date: ISODate, amount: Cents) => void
  skipCharge: (id: string, date: ISODate) => void

  addInvestment: (input: NewInvestmentInput) => string
  updateInvestment: (id: string, input: Partial<InvestmentInput>) => void
  /** Borra la inversión y todas sus operaciones. */
  deleteInvestment: (id: string) => void
  /** Apunta el precio de un día (uno por día: si ya había, lo sustituye). */
  setInvestmentPrice: (id: string, price: Cents, date?: ISODate) => void
  deletePrice: (id: string) => void
  addOperation: (input: OperationInput) => string
  updateOperation: (id: string, input: OperationInput) => void
  deleteOperation: (id: string) => void

  addPlan: (input: PlanInput) => string
  /** Al cambiar la fecha, empieza a contar desde la nueva. */
  updatePlan: (id: string, input: PlanInput) => void
  deletePlan: (id: string) => void
  setPlanPaused: (id: string, paused: boolean) => void
  /** Marca una aportación como apuntada u omitida. */
  markPlanProcessed: (id: string, date: ISODate) => void

  replaceAll: (data: FinanceData) => void
  resetAll: () => void
}

export type FinanceState = FinanceData & Actions

export const emptyData: FinanceData = {
  profile: null,
  transactions: [],
  goals: [],
  contributions: [],
  planned: [],
  recurring: [],
  investments: [],
  operations: [],
  prices: [],
  plans: [],
  settings: { theme: 'system' },
}

/** Completa datos de versiones anteriores con lo que les falte. */
export function normalizeData(data: Partial<FinanceData>): FinanceData {
  const merged = { ...emptyData, ...data }
  return {
    ...merged,
    investments: merged.investments.map(migrateInvestment),
    operations: merged.operations.map(migrateOperation),
  }
}

function chargeTransaction(r: RecurringExpense, date: ISODate, amount = r.amount): Transaction {
  return {
    id: chargeId(r.id, date),
    type: 'expense',
    amount,
    categoryId: r.categoryId,
    note: r.name,
    date,
    createdAt: new Date().toISOString(),
    recurringId: r.id,
  }
}

const now = () => new Date().toISOString()

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set, get) => ({
      ...emptyData,

      completeOnboarding: ({ name, initialBalance }) => {
        const createdAt = now()
        set({
          profile: { name: name.trim(), createdAt },
          transactions:
            initialBalance > 0
              ? [
                  {
                    id: createId(),
                    type: 'income',
                    amount: initialBalance,
                    categoryId: INITIAL_BALANCE_CATEGORY,
                    note: '',
                    date: today(),
                    createdAt,
                  },
                ]
              : [],
        })
      },

      updateProfile: ({ name }) => {
        const profile = get().profile
        if (profile) set({ profile: { ...profile, name: name.trim() } })
      },

      setTheme: (theme) => {
        set((s) => ({ settings: { ...s.settings, theme } }))
      },

      addTransaction: (input) => {
        set((s) => ({
          transactions: [...s.transactions, { ...input, id: createId(), createdAt: now() }],
        }))
      },

      updateTransaction: (id, input) => {
        set((s) => ({
          transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...input } : t)),
        }))
      },

      deleteTransaction: (id) => {
        set((s) => ({
          transactions: s.transactions.filter((t) => t.id !== id),
        }))
      },

      addGoal: (input) => {
        const id = createId()
        set((s) => ({ goals: [...s.goals, { ...input, id, createdAt: now() }] }))
        return id
      },

      updateGoal: (id, input) => {
        set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...input } : g)) }))
      },

      deleteGoal: (id) => {
        // El dinero apartado vuelve al disponible al borrar sus aportaciones.
        set((s) => ({
          goals: s.goals.filter((g) => g.id !== id),
          contributions: s.contributions.filter((c) => c.goalId !== id),
          planned: s.planned.map((p) => (p.goalId === id ? { ...p, goalId: null } : p)),
        }))
      },

      addContribution: (goalId, amount, date = today()) => {
        if (amount === 0) return
        set((s) => ({
          contributions: [
            ...s.contributions,
            { id: createId(), goalId, amount, date, createdAt: now() },
          ],
        }))
      },

      deleteContribution: (id) => {
        set((s) => ({ contributions: s.contributions.filter((c) => c.id !== id) }))
      },

      addPlanned: (input) => {
        set((s) => ({
          planned: [
            ...s.planned,
            { ...input, id: createId(), createdAt: now(), status: 'pending', doneAt: null },
          ],
        }))
      },

      updatePlanned: (id, input) => {
        set((s) => ({ planned: s.planned.map((p) => (p.id === id ? { ...p, ...input } : p)) }))
      },

      deletePlanned: (id) => {
        set((s) => ({ planned: s.planned.filter((p) => p.id !== id) }))
      },

      completePlanned: (id, { amount, date }) => {
        const state = get()
        const purchase = state.planned.find((p) => p.id === id)
        if (!purchase) return
        const createdAt = now()

        const contributions = [...state.contributions]
        if (purchase.goalId) {
          const saved = getSavedByGoal(state.contributions).get(purchase.goalId) ?? 0
          const fromGoal = Math.min(Math.max(0, saved), amount)
          if (fromGoal > 0) {
            contributions.push({
              id: createId(),
              goalId: purchase.goalId,
              amount: -fromGoal,
              date,
              createdAt,
            })
          }
        }

        set({
          contributions,
          transactions: [
            ...state.transactions,
            {
              id: createId(),
              type: 'expense',
              amount,
              categoryId: purchase.categoryId,
              note: purchase.name,
              date,
              createdAt,
            },
          ],
          planned: state.planned.map((p) =>
            p.id === id ? { ...p, status: 'done', doneAt: date } : p,
          ),
        })
      },

      addRecurring: (input) => {
        const id = createId()
        set((s) => ({
          recurring: [
            ...s.recurring,
            { ...input, id, createdAt: now(), pausedAt: null, lastProcessed: null },
          ],
        }))
        get().processRecurring()
        return id
      },

      updateRecurring: (id, input) => {
        set((s) => ({
          recurring: s.recurring.map((r) => {
            if (r.id !== id) return r
            const rescheduled = r.anchorDate !== input.anchorDate || r.frequency !== input.frequency
            return {
              ...r,
              ...input,
              lastProcessed: rescheduled ? dayBefore(input.anchorDate) : r.lastProcessed,
            }
          }),
        }))
        get().processRecurring()
      },

      deleteRecurring: (id) => {
        set((s) => ({
          recurring: s.recurring.filter((r) => r.id !== id),
          transactions: s.transactions.map((t) =>
            t.recurringId === id ? { ...t, recurringId: null } : t,
          ),
        }))
      },

      pauseRecurring: (id) => {
        set((s) => ({
          recurring: s.recurring.map((r) => (r.id === id ? { ...r, pausedAt: today() } : r)),
        }))
      },

      resumeRecurring: (id) => {
        const yesterday = dayBefore(today())
        set((s) => ({
          recurring: s.recurring.map((r) =>
            r.id === id
              ? {
                  ...r,
                  pausedAt: null,
                  lastProcessed:
                    r.lastProcessed && r.lastProcessed > yesterday ? r.lastProcessed : yesterday,
                }
              : r,
          ),
        }))
        get().processRecurring()
      },

      processRecurring: (day = today()) => {
        const state = get()
        const existing = new Set(state.transactions.map((t) => t.id))
        const added: Transaction[] = []
        const recurring = state.recurring.map((r) => {
          if (!r.autoAdd) return r
          const due = dueOccurrences(r, day)
          if (due.length === 0) return r
          for (const date of due) {
            const tx = chargeTransaction(r, date)
            if (!existing.has(tx.id)) {
              existing.add(tx.id)
              added.push(tx)
            }
          }
          return { ...r, lastProcessed: due.at(-1) ?? r.lastProcessed }
        })
        const changed = recurring.some((r, i) => r !== state.recurring[i])
        if (changed) set({ recurring, transactions: [...state.transactions, ...added] })
        return added
      },

      confirmCharge: (id, date, amount) => {
        const state = get()
        const r = state.recurring.find((item) => item.id === id)
        if (!r) return
        const tx = chargeTransaction(r, date, amount)
        set({
          transactions: state.transactions.some((t) => t.id === tx.id)
            ? state.transactions
            : [...state.transactions, tx],
          recurring: state.recurring.map((item) =>
            item.id === id ? { ...item, lastProcessed: date } : item,
          ),
        })
      },

      skipCharge: (id, date) => {
        set((s) => ({
          recurring: s.recurring.map((r) => (r.id === id ? { ...r, lastProcessed: date } : r)),
        }))
      },

      addInvestment: (input) => {
        const id = createId()
        set((s) => ({
          investments: [
            ...s.investments,
            migrateInvestment({ ...input, id, price: null, priceDate: null, createdAt: now() }),
          ],
        }))
        return id
      },

      updateInvestment: (id, input) => {
        set((s) => ({
          investments: s.investments.map((i) => (i.id === id ? { ...i, ...input } : i)),
        }))
      },

      deleteInvestment: (id) => {
        set((s) => ({
          investments: s.investments.filter((i) => i.id !== id),
          operations: s.operations.filter((o) => o.investmentId !== id),
          prices: s.prices.filter((p) => p.investmentId !== id),
          plans: s.plans.filter((p) => p.investmentId !== id),
        }))
      },

      setInvestmentPrice: (id, price, date = today()) => {
        set((s) => {
          // Uno por inversión y día: si ya había, se reutiliza su id (también entre dispositivos).
          const existing = s.prices.find((p) => p.investmentId === id && p.date === date)
          const entry = { id: existing?.id ?? chargeId(id, date), investmentId: id, date, price }
          return {
            prices: existing
              ? s.prices.map((p) => (p.id === existing.id ? entry : p))
              : [...s.prices, entry],
            // El precio actual es siempre el más reciente.
            investments: s.investments.map((i) =>
              i.id === id && (i.priceDate === null || date >= i.priceDate)
                ? { ...i, price, priceDate: date }
                : i,
            ),
          }
        })
      },

      deletePrice: (id) => {
        set((s) => {
          const removed = s.prices.find((p) => p.id === id)
          const prices = s.prices.filter((p) => p.id !== id)
          if (!removed) return { prices }
          const latest = prices
            .filter((p) => p.investmentId === removed.investmentId)
            .sort((a, b) => b.date.localeCompare(a.date))[0]
          return {
            prices,
            investments: s.investments.map((i) =>
              i.id === removed.investmentId && i.priceDate === removed.date
                ? { ...i, price: latest?.price ?? null, priceDate: latest?.date ?? null }
                : i,
            ),
          }
        })
      },

      addOperation: (input) => {
        const id = createId()
        set((s) => ({ operations: [...s.operations, { ...input, id, createdAt: now() }] }))
        return id
      },

      updateOperation: (id, input) => {
        set((s) => ({
          operations: s.operations.map((o) => (o.id === id ? { ...o, ...input } : o)),
        }))
      },

      deleteOperation: (id) => {
        set((s) => ({ operations: s.operations.filter((o) => o.id !== id) }))
      },

      addPlan: (input) => {
        const id = createId()
        set((s) => ({
          plans: [
            ...s.plans,
            { ...input, id, lastProcessed: null, pausedAt: null, createdAt: now() },
          ],
        }))
        return id
      },

      updatePlan: (id, input) => {
        set((s) => ({
          plans: s.plans.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...input,
                  lastProcessed:
                    input.anchorDate !== p.anchorDate || input.frequency !== p.frequency
                      ? null
                      : p.lastProcessed,
                }
              : p,
          ),
        }))
      },

      deletePlan: (id) => {
        set((s) => ({ plans: s.plans.filter((p) => p.id !== id) }))
      },

      setPlanPaused: (id, paused) => {
        set((s) => ({
          plans: s.plans.map((p) => {
            if (p.id !== id) return p
            if (paused) return { ...p, pausedAt: today() }
            // Al reanudar no se piden las aportaciones del tiempo en pausa.
            return { ...p, pausedAt: null, lastProcessed: dayBefore(today()) }
          }),
        }))
      },

      markPlanProcessed: (id, date) => {
        set((s) => ({
          plans: s.plans.map((p) =>
            p.id === id && (p.lastProcessed === null || date > p.lastProcessed)
              ? { ...p, lastProcessed: date }
              : p,
          ),
        }))
      },

      replaceAll: (data) => {
        set(normalizeData(data))
      },

      resetAll: () => {
        set({ ...emptyData, settings: get().settings })
      },
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: ({
        profile,
        transactions,
        goals,
        contributions,
        planned,
        recurring,
        investments,
        operations,
        prices,
        plans,
        settings,
      }) => ({
        profile,
        transactions,
        goals,
        contributions,
        planned,
        recurring,
        investments,
        operations,
        prices,
        plans,
        settings,
      }),
      // Cuando cambie el formato de los datos, se sube STORAGE_VERSION y se migra aquí.
      // v2: gastos recurrentes. v3: cartera de inversión. v4: efectivo del bróker
      // (`source` en lugar de `affectsBalance`). v5: ficha, retenciones, historial de
      // precios y aportaciones periódicas.
      migrate: (persisted) => normalizeData(persisted as Partial<FinanceData>),
    },
  ),
)

export function selectData(s: FinanceState): FinanceData {
  return {
    profile: s.profile,
    transactions: s.transactions,
    goals: s.goals,
    contributions: s.contributions,
    planned: s.planned,
    recurring: s.recurring,
    investments: s.investments,
    operations: s.operations,
    prices: s.prices,
    plans: s.plans,
    settings: s.settings,
  }
}

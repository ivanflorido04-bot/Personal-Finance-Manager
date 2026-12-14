import {
  Award,
  Briefcase,
  Bus,
  Ellipsis,
  Flag,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  House,
  type LucideIcon,
  Repeat,
  Shirt,
  ShoppingBasket,
  Tag,
  Ticket,
} from 'lucide-react'

import { type ColorKey, type TransactionType } from '@/types/models'

export interface Category {
  id: string
  name: string
  type: TransactionType
  icon: LucideIcon
  color: ColorKey
}

export const INITIAL_BALANCE_CATEGORY = 'initial-balance'

export const expenseCategories: Category[] = [
  { id: 'food', name: 'Comida', type: 'expense', icon: ShoppingBasket, color: 'orange' },
  { id: 'transport', name: 'Transporte', type: 'expense', icon: Bus, color: 'accent' },
  { id: 'leisure', name: 'Ocio', type: 'expense', icon: Ticket, color: 'purple' },
  { id: 'clothes', name: 'Ropa', type: 'expense', icon: Shirt, color: 'pink' },
  { id: 'subscriptions', name: 'Suscripciones', type: 'expense', icon: Repeat, color: 'indigo' },
  { id: 'education', name: 'Estudios', type: 'expense', icon: GraduationCap, color: 'teal' },
  { id: 'health', name: 'Salud', type: 'expense', icon: HeartPulse, color: 'red' },
  { id: 'gifts', name: 'Regalos', type: 'expense', icon: Gift, color: 'yellow' },
  { id: 'home', name: 'Hogar', type: 'expense', icon: House, color: 'brown' },
  { id: 'other-expense', name: 'Otros', type: 'expense', icon: Ellipsis, color: 'gray' },
]

export const incomeCategories: Category[] = [
  { id: 'work', name: 'Trabajo', type: 'income', icon: Briefcase, color: 'green' },
  { id: 'allowance', name: 'Paga', type: 'income', icon: HandCoins, color: 'mint' },
  { id: 'sale', name: 'Venta', type: 'income', icon: Tag, color: 'orange' },
  { id: 'grant', name: 'Beca', type: 'income', icon: Award, color: 'indigo' },
  { id: 'gift-income', name: 'Regalo', type: 'income', icon: Gift, color: 'pink' },
  { id: 'other-income', name: 'Otros', type: 'income', icon: Ellipsis, color: 'gray' },
]

const initialBalance: Category = {
  id: INITIAL_BALANCE_CATEGORY,
  name: 'Saldo inicial',
  type: 'income',
  icon: Flag,
  color: 'accent',
}

const all = new Map(
  [...expenseCategories, ...incomeCategories, initialBalance].map((c) => [c.id, c]),
)

const fallback: Category = {
  id: 'unknown',
  name: 'Sin categoría',
  type: 'expense',
  icon: Ellipsis,
  color: 'gray',
}

export function getCategory(id: string): Category {
  return all.get(id) ?? fallback
}

export function categoriesFor(type: TransactionType) {
  return type === 'income' ? incomeCategories : expenseCategories
}

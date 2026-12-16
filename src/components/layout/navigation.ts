import {
  ArrowLeftRight,
  CalendarClock,
  ChartColumn,
  House,
  type LucideIcon,
  Settings,
  Target,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export const mainNav: NavItem[] = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/movimientos', label: 'Movimientos', icon: ArrowLeftRight },
  { to: '/objetivos', label: 'Objetivos', icon: Target },
  { to: '/planes', label: 'Planes', icon: CalendarClock },
  { to: '/estadisticas', label: 'Estadísticas', icon: ChartColumn },
]

export const settingsNav: NavItem = { to: '/ajustes', label: 'Ajustes', icon: Settings }

/** Indica si una entrada del menú corresponde a la ruta actual (incluye subrutas). */
export function isActivePath(to: string, pathname: string) {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

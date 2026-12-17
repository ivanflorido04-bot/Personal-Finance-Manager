import { Link, useLocation } from 'react-router'

import { cn } from '@/lib/cn'
import { useFinanceStore } from '@/store'

import { isActivePath, settingsNav } from './navigation'

/**
 * Acceso a Ajustes en móvil, arriba a la derecha, como el avatar de las apps de Apple.
 * En móvil no hay barra lateral: la barra de pestañas ya lleva las secciones.
 */
export function ProfileButton({ className }: { className?: string }) {
  const name = useFinanceStore((s) => s.profile?.name)
  const { pathname } = useLocation()
  if (isActivePath(settingsNav.to, pathname)) return null
  const initial = name?.trim().charAt(0).toUpperCase()
  const Icon = settingsNav.icon

  return (
    <Link
      to={settingsNav.to}
      aria-label={settingsNav.label}
      className={cn(
        'group relative flex size-10 items-center justify-center rounded-full bg-surface text-label shadow-card outline-none select-none',
        'transition-[box-shadow,transform] duration-300 ease-ios active:scale-[0.92]',
        'focus-visible:ring-2 focus-visible:ring-accent/60',
        className,
      )}
    >
      {initial ? (
        <span aria-hidden className="text-[15px] font-semibold tracking-[-0.02em]">
          {initial}
        </span>
      ) : (
        <Icon aria-hidden className="size-[19px]" strokeWidth={1.9} />
      )}
    </Link>
  )
}

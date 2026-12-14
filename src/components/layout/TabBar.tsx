import { NavLink } from 'react-router'

import { cn } from '@/lib/cn'

import { mainNav } from './navigation'

/** Barra de pestañas inferior para móvil, translúcida como la de iOS. */
export function TabBar() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-separator bg-bar pb-safe backdrop-blur-xl backdrop-saturate-150 md:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {mainNav.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[10px] font-medium transition-colors',
                  isActive ? 'text-accent' : 'text-label-2 active:text-label',
                )
              }
            >
              <Icon className="size-6" strokeWidth={1.75} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

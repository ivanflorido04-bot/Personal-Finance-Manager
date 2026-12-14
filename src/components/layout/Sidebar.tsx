import { Wallet } from 'lucide-react'
import { NavLink } from 'react-router'

import { cn } from '@/lib/cn'
import { useFinanceStore } from '@/store'

import { mainNav, type NavItem, settingsNav } from './navigation'

function SidebarLink({ to, label, icon: Icon }: NavItem) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'group flex items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-medium transition-colors',
          isActive ? 'bg-fill text-label' : 'text-label-2 hover:bg-fill-2 hover:text-label',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={cn('size-5 transition-colors', isActive ? 'text-accent' : 'text-label-2')}
            strokeWidth={1.75}
          />
          {label}
        </>
      )}
    </NavLink>
  )
}

/** Navegación lateral para pantallas grandes. */
export function Sidebar() {
  const name = useFinanceStore((s) => s.profile?.name)
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-separator bg-surface/60 px-4 py-6 backdrop-blur-xl md:flex">
      <div className="mb-8 flex items-center gap-3 px-2">
        <span className="flex size-9 items-center justify-center rounded-[10px] bg-linear-to-br from-accent to-indigo text-white shadow-sm">
          <Wallet className="size-5" strokeWidth={2} />
        </span>
        <div className="leading-tight">
          <p className="text-[15px] font-semibold">Finanzas</p>
          {name && <p className="text-[13px] text-label-2">{name}</p>}
        </div>
      </div>
      <nav aria-label="Principal" className="flex flex-1 flex-col gap-1">
        {mainNav.map((item) => (
          <SidebarLink key={item.to} {...item} />
        ))}
        <div className="mt-auto">
          <SidebarLink {...settingsNav} />
        </div>
      </nav>
    </aside>
  )
}

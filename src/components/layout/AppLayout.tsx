import { NavLink, Outlet } from 'react-router'

import { cn } from '@/lib/cn'

const navItems = [
  { to: '/', label: 'Resumen' },
  { to: '/transactions', label: 'Movimientos' },
] as const

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-slate-200 bg-white md:w-60 md:border-r md:border-b-0">
        <div className="px-6 py-5 text-lg font-semibold text-brand-700">Finanzas</div>
        <nav aria-label="Principal" className="flex gap-1 px-3 pb-3 md:flex-col">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6 md:p-10">
        <Outlet />
      </main>
    </div>
  )
}

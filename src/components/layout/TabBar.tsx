import { NavLink, useLocation, useNavigate } from 'react-router'

import { GLASS_KEY_ATTR, GlassCapsule, useGlassIndicator } from '@/components/ui'
import { cn } from '@/lib/cn'

import { isActivePath, mainNav } from './navigation'

/** Barra de pestañas flotante para móvil, de cristal, con un indicador Liquid Glass que se desliza. */
export function TabBar() {
  const { pathname } = useLocation()
  const activeTo = mainNav.find(({ to }) => isActivePath(to, pathname))?.to ?? null
  const navigate = useNavigate()
  // El cristal se puede agarrar y soltar sobre otra pestaña, como en la barra lateral.
  const { containerRef, values, visible, reduceMotion, lifted, dropTarget, dragProps } =
    useGlassIndicator<HTMLUListElement>(activeTo, {
      onSelect: (to) => {
        void navigate(to)
      },
    })
  const highlightedTo = dropTarget ?? activeTo
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <ul
        ref={containerRef}
        {...dragProps}
        className="relative mx-auto flex max-w-md rounded-[30px] glass p-1.5"
      >
        {mainNav.map(({ to, label, icon: Icon }) => {
          const active = to === activeTo
          const highlighted = to === highlightedTo
          return (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={to === '/'}
                {...{ [GLASS_KEY_ATTR]: to }}
                draggable={active ? false : undefined}
                className={cn(
                  'relative flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-[24px] text-[10px] font-semibold tracking-[-0.005em] transition-[color,transform] duration-200 active:scale-[0.94]',
                  highlighted ? 'text-accent' : 'text-label-2',
                  active && 'touch-none [-webkit-touch-callout:none]',
                )}
              >
                <Icon className="relative size-[22px]" strokeWidth={highlighted ? 2.1 : 1.8} />
                <span className="relative">{label}</span>
              </NavLink>
            </li>
          )
        })}
        <GlassCapsule
          values={values}
          visible={visible}
          reduceMotion={reduceMotion}
          lifted={lifted}
          radius={24}
        />
      </ul>
    </nav>
  )
}

import { NavLink, useLocation, useNavigate } from 'react-router'

import { GLASS_KEY_ATTR, GlassCapsule, useGlassIndicator } from '@/components/ui'
import { cn } from '@/lib/cn'

import { isActivePath, mainNav } from './navigation'

/**
 * Barra de pestañas flotante para móvil, de cristal, con un indicador Liquid Glass que se desliza.
 *
 * Como en iOS, el cristal se arrastra con el dedo: deslizando en horizontal desde la pestaña
 * activa, sin pulsación larga; al soltarlo navega a la pestaña que queda debajo. El
 * contenedor lleva `touch-action: pan-y` para que el navegador no se quede el gesto
 * horizontal, pero un deslizamiento vertical sigue desplazando la página.
 */
export function TabBar() {
  const { pathname } = useLocation()
  const activeTo = mainNav.find(({ to }) => isActivePath(to, pathname))?.to ?? null
  const navigate = useNavigate()
  const { containerRef, values, visible, reduceMotion, lifted, dropTarget, dragProps } =
    useGlassIndicator<HTMLUListElement>(activeTo, {
      touchDrag: 'immediate',
      haptics: true,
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
        className="relative mx-auto flex max-w-md touch-pan-y rounded-[30px] glass p-1.5 select-none [-webkit-touch-callout:none]"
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
                  'relative flex h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-[24px] px-0.5 text-[10px] font-semibold tracking-[-0.005em] transition-[color,transform] duration-200',
                  !lifted && 'active:scale-[0.94]',
                  highlighted ? 'text-accent' : 'text-label-2',
                )}
              >
                <Icon className="relative size-[22px]" strokeWidth={highlighted ? 2.1 : 1.8} />
                <span className="relative max-w-full truncate">{label}</span>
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

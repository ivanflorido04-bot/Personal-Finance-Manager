import { motion, stagger, useReducedMotion, type Variants } from 'motion/react'
import { NavLink, useLocation, useNavigate } from 'react-router'

import { GlassCapsule } from '@/components/ui'
import { APP_NAME } from '@/lib/brand'
import { cn } from '@/lib/cn'
import { sidebarClose, sidebarOpen } from '@/lib/motion'
import { useFinanceStore } from '@/store'

import { BrandMark } from './BrandMark'
import { MenuButton } from './MenuButton'
import { isActivePath, mainNav, type NavItem, settingsNav } from './navigation'
import { NAV_TARGET_ATTR, useNavIndicator } from './useNavIndicator'
import { useSidebar } from './useSidebar'

const PANEL_ID = 'app-sidebar'
/** Ancho de la barra más el de su sombra: cerrada queda fuera de la vista por completo. */
const HIDDEN_X = -288

const panelVariants: Variants = {
  open: {
    x: 0,
    transition: { ...sidebarOpen, delayChildren: stagger(0.022, { startDelay: 0.05 }) },
  },
  closed: { x: HIDDEN_X, transition: sidebarClose },
}

/** Con movimiento reducido: solo un fundido corto, sin desplazamientos. */
const panelVariantsReduced: Variants = {
  open: { x: 0, opacity: 1, transition: { duration: 0.16 } },
  closed: { x: 0, opacity: 0, transition: { duration: 0.16 } },
}

/**
 * Los elementos llegan escalonados justo detrás del panel. Al cerrar no se mueven:
 * se reinician cuando el panel ya está fuera de la vista.
 */
const itemVariants: Variants = {
  open: { opacity: 1, x: 0, transition: { type: 'spring', bounce: 0, visualDuration: 0.42 } },
  closed: { opacity: 0, x: -14, transition: { duration: 0, delay: 0.3 } },
}

const itemVariantsReduced: Variants = { open: {}, closed: {} }

/** La marca se posa con un leve crecimiento; el resto de la cabecera llega como un elemento más. */
const brandVariants: Variants = {
  open: {
    opacity: 1,
    scale: 1,
    transition: { type: 'spring', bounce: 0.2, visualDuration: 0.45 },
  },
  closed: { opacity: 0, scale: 0.86, transition: { duration: 0, delay: 0.3 } },
}

/** El separador se dibuja de izquierda a derecha, siguiendo la dirección del panel. */
const dividerVariants: Variants = {
  open: {
    scaleX: 1,
    opacity: 1,
    transition: { type: 'spring', bounce: 0, visualDuration: 0.6 },
  },
  closed: { scaleX: 0, opacity: 0, transition: { duration: 0, delay: 0.3 } },
}

function SidebarLink({
  to,
  label,
  icon: Icon,
  current,
  highlighted,
  dragging,
  onNavigate,
}: NavItem & {
  /** Es la sección de la ruta actual (desde aquí se puede arrastrar el cristal). */
  current: boolean
  /** Se muestra destacada: la actual o, mientras se arrastra, el destino. */
  highlighted: boolean
  /** Se está arrastrando el cristal: sin efectos de hover que distraigan. */
  dragging: boolean
  onNavigate?: (() => void) | undefined
}) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      onClick={onNavigate}
      {...{ [NAV_TARGET_ATTR]: to }}
      // La sección actual se arrastra con el cristal, no como un enlace nativo.
      draggable={current ? false : undefined}
      className={cn(
        'group relative flex h-9 items-center gap-3 rounded-[10px] px-3 text-[14px] font-medium transition-colors duration-200',
        highlighted ? 'text-label' : cn('text-label-2', !dragging && 'hover:text-label'),
        current && 'touch-none [-webkit-touch-callout:none]',
      )}
    >
      {!highlighted && !dragging && (
        <span className="absolute inset-0 rounded-[10px] bg-fill-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
      )}
      <Icon
        className={cn(
          'relative size-[18px] transition-colors duration-200',
          highlighted ? 'text-accent' : cn('text-label-3', !dragging && 'group-hover:text-label-2'),
        )}
        strokeWidth={1.9}
      />
      <span className="relative">{label}</span>
    </NavLink>
  )
}

const NAV_ITEMS = [...mainNav, settingsNav]

/**
 * Navegación lateral, solo desde tableta (en móvil están la barra de pestañas y
 * el botón de perfil). Con ratón aparece al acercar el cursor al borde izquierdo
 * (o con el botón) y se oculta sola; en pantallas táctiles la controla el botón.
 * Flota sobre el contenido, así abrirla o cerrarla nunca lo desplaza.
 */
export function Sidebar() {
  const name = useFinanceStore((s) => s.profile?.name)
  const { pathname } = useLocation()
  const initial = name?.trim().charAt(0).toUpperCase()
  const reduce = Boolean(useReducedMotion())
  const { open, autoHide, close, panelProps, buttonProps, edgeProps } = useSidebar()
  const navigate = useNavigate()
  const activeTo = NAV_ITEMS.find((link) => isActivePath(link.to, pathname))?.to ?? null
  const indicator = useNavIndicator({
    activeTo,
    reduceMotion: reduce,
    onSelect: (to) => {
      void navigate(to)
    },
  })
  const highlightedTo = indicator.dropTarget ?? activeTo

  const item = reduce ? itemVariantsReduced : itemVariants
  // En táctil, tocar una sección (también la actual) cierra la barra.
  const onNavigate = autoHide
    ? undefined
    : () => {
        close()
      }

  return (
    <>
      {autoHide && !open && (
        <div
          aria-hidden
          className="fixed inset-y-0 left-0 z-[45] w-3 max-md:hidden"
          {...edgeProps}
        />
      )}

      {!autoHide && (
        <motion.div
          aria-hidden
          initial={false}
          animate={{ opacity: open ? 1 : 0 }}
          transition={{ duration: open ? 0.3 : 0.22, ease: 'easeOut' }}
          onClick={() => {
            close({ manual: true })
          }}
          className={cn(
            'fixed inset-0 z-[44] bg-black/30 max-md:hidden dark:bg-black/60',
            !open && 'pointer-events-none',
          )}
        />
      )}

      {/* Antes que el panel en el DOM: con Tab, del botón se pasa directo a las secciones. */}
      <MenuButton
        open={open}
        controls={PANEL_ID}
        {...buttonProps}
        className="fixed top-4 left-4 z-[46] max-md:hidden"
      />

      <motion.aside
        id={PANEL_ID}
        aria-label="Menú"
        tabIndex={-1}
        inert={!open}
        initial={false}
        animate={open ? 'open' : 'closed'}
        variants={reduce ? panelVariantsReduced : panelVariants}
        {...panelProps}
        className={cn(
          'fixed inset-y-0 left-0 z-[45] flex w-64 max-w-[82vw] flex-col bg-bg px-3 outline-none max-md:hidden',
          'pt-4 pb-6',
          'shadow-[0_0_0_1px_var(--hairline),16px_0_48px_-20px_rgb(0_0_0/0.22)]',
          !open && 'pointer-events-none',
        )}
      >
        {/* Luz ambiental muy tenue en la esquina: da profundidad a la cabecera sin dibujar nada. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(90%_70%_at_18%_0%,rgb(255_255_255/0.7),transparent_70%)] dark:bg-[radial-gradient(90%_70%_at_18%_0%,rgb(255_255_255/0.055),transparent_70%)]"
        />

        {/* Fila de cabecera: el botón de menú (fijo) ocupa el hueco de la izquierda. */}
        <div className="relative flex h-10 items-center gap-3 pl-[54px]">
          <motion.span variants={reduce ? itemVariantsReduced : brandVariants}>
            <BrandMark className="size-[30px] rounded-[9px] ring-1 ring-black/5 dark:ring-white/10" />
          </motion.span>
          <motion.div variants={item} className="flex min-w-0 flex-col leading-none">
            <p className="text-[15px] font-semibold tracking-[-0.022em] text-label">{APP_NAME}</p>
            <p className="mt-[3px] text-[11px] font-medium tracking-[-0.005em] text-label-3">
              Personal
            </p>
          </motion.div>
        </div>

        {/* Separador que se desvanece hacia la derecha: integrado, sin línea de borde a borde. */}
        <motion.div
          aria-hidden
          variants={reduce ? itemVariantsReduced : dividerVariants}
          className="relative mx-3 mt-6 mb-5 h-px origin-left bg-linear-to-r from-hairline via-hairline/60 to-transparent"
        />

        <nav
          aria-label="Principal"
          className="relative flex flex-1 flex-col"
          {...indicator.navProps}
        >
          <motion.p
            variants={item}
            className="mb-1.5 px-3 text-[11px] leading-4 font-medium tracking-[0.08em] text-label-3 uppercase"
          >
            Menú
          </motion.p>
          <div className="flex flex-col gap-0.5">
            {mainNav.map((link) => (
              <motion.div key={link.to} variants={item}>
                <SidebarLink
                  {...link}
                  current={link.to === activeTo}
                  highlighted={link.to === highlightedTo}
                  dragging={indicator.lifted}
                  onNavigate={onNavigate}
                />
              </motion.div>
            ))}
          </div>

          <motion.div
            variants={item}
            className="mt-auto flex flex-col gap-0.5 border-t border-separator pt-3"
          >
            <SidebarLink
              {...settingsNav}
              current={settingsNav.to === activeTo}
              highlighted={settingsNav.to === highlightedTo}
              dragging={indicator.lifted}
              onNavigate={onNavigate}
            />
            {name && (
              <div className="mt-2 flex items-center gap-2.5 px-3 py-1.5">
                <span
                  aria-hidden
                  className="flex size-7 items-center justify-center rounded-full bg-fill text-[12px] font-semibold text-label-2"
                >
                  {initial}
                </span>
                <span className="truncate text-[13px] font-medium text-label-2">{name}</span>
              </div>
            )}
          </motion.div>

          {/* Un único cristal para toda la navegación: se desliza entre secciones. */}
          <motion.div variants={item} className="pointer-events-none absolute inset-0">
            <GlassCapsule
              values={indicator.values}
              visible={indicator.measured && activeTo !== null}
              lifted={indicator.lifted}
              reduceMotion={reduce}
            />
          </motion.div>
        </nav>
      </motion.aside>
    </>
  )
}

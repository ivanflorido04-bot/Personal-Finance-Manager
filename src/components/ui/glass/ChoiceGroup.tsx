import {
  type ComponentProps,
  createContext,
  type KeyboardEvent,
  type ReactNode,
  use,
  useState,
} from 'react'

import { cn } from '@/lib/cn'

import { GlassCapsule } from './GlassCapsule'
import { GLASS_KEY_ATTR, useGlassIndicator } from './useGlassIndicator'

interface ChoiceContext {
  value: string
  /** La que se ve elegida: mientras se arrastra el cristal, la que tiene debajo. */
  highlighted: string
  dragging: boolean
  select: (value: string) => void
}

const Context = createContext<ChoiceContext | null>(null)

interface ChoiceGroupProps<T extends string> {
  value: T | '' | null | undefined
  onChange: (value: T) => void
  /** Nombre accesible del grupo. */
  label: string
  /** Las opciones: `<ChoiceOption>` (pueden ir envueltas en cualquier maquetación). */
  children: ReactNode
  id?: string
  className?: string
  /** Radio de la cápsula en px; por defecto, cápsula completa. */
  radius?: number
  /** Cuánto sobresale el cristal alrededor de la opción (p. ej. muestras de color). */
  outset?: number
  /** Matiz del cristal (color CSS); por defecto, el acento de la app. */
  tint?: string
}

/**
 * Grupo de opciones de elección única con indicador Liquid Glass.
 *
 * Es la base de TODOS los selectores de la app (segmentados, filtros, periodos,
 * categorías, iconos, colores…): cualquier selector nuevo se construye con él para
 * heredar el cristal, su animación y el comportamiento accesible:
 *
 * - `role="radiogroup"` con opciones `role="radio"` y un único punto de tabulación.
 * - Flechas (también en cuadrícula, por posición), Inicio y Fin seleccionan.
 * - El cristal se desliza con un muelle; con movimiento reducido, salta.
 * - El cristal se puede agarrar y arrastrar hasta otra opción (ratón: pulsar y mover;
 *   táctil: mantener pulsado). Mientras, la opción de debajo lleva `data-highlighted`.
 *
 * ```tsx
 * <ChoiceGroup label="Periodo" value={range} onChange={setRange} className="flex">
 *   <ChoiceOption value="6m">6 meses</ChoiceOption>
 *   <ChoiceOption value="12m">12 meses</ChoiceOption>
 * </ChoiceGroup>
 * ```
 */
export function ChoiceGroup<T extends string>({
  value,
  onChange,
  label,
  children,
  id,
  className,
  radius,
  outset,
  tint,
}: ChoiceGroupProps<T>) {
  const current = value ?? ''
  const { containerRef, values, visible, reduceMotion, lifted, dropTarget, dragProps } =
    useGlassIndicator(current, {
      outset,
      onSelect: (next) => {
        onChange(next as T)
      },
    })
  const [pressed, setPressed] = useState(false)

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const container = containerRef.current
    const from = event.target
    if (!container || !(from instanceof HTMLElement) || !from.hasAttribute(GLASS_KEY_ATTR)) return
    const options = Array.from(
      container.querySelectorAll<HTMLButtonElement>(`[${GLASS_KEY_ATTR}]:not(:disabled)`),
    )
    let next: HTMLElement | undefined
    if (event.key === 'Home') next = options[0]
    else if (event.key === 'End') next = options.at(-1)
    else next = neighbour(options, from, event.key)
    if (!next) return
    event.preventDefault()
    next.focus()
    onChange(next.getAttribute(GLASS_KEY_ATTR) as T)
  }

  const context: ChoiceContext = {
    value: current,
    highlighted: dropTarget ?? current,
    dragging: lifted,
    select: (next) => {
      onChange(next as T)
    },
  }

  return (
    <Context value={context}>
      {/* Las opciones son botones: el teclado se gestiona aquí para todo el grupo. */}
      {/* eslint-disable-next-line jsx-a11y/interactive-supports-focus */}
      <div
        ref={containerRef}
        id={id}
        role="radiogroup"
        aria-label={label}
        className={cn('relative', className)}
        onKeyDown={onKeyDown}
        onClickCapture={dragProps.onClickCapture}
        onContextMenu={dragProps.onContextMenu}
        onPointerDown={(event) => {
          if (event.button === 0) setPressed(true)
          dragProps.onPointerDown(event)
        }}
        onPointerUp={() => {
          setPressed(false)
        }}
        onPointerCancel={() => {
          setPressed(false)
        }}
        onPointerLeave={() => {
          setPressed(false)
        }}
      >
        {children}
        <GlassCapsule
          values={values}
          visible={visible}
          lifted={pressed || lifted}
          reduceMotion={reduceMotion}
          radius={radius}
          tint={tint}
        />
      </div>
    </Context>
  )
}

/** Opción vecina en la dirección de la flecha, según su posición en pantalla. */
function neighbour(options: HTMLElement[], from: HTMLElement, key: string) {
  const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[key]
  if (!dir) return undefined
  const [dx = 0, dy = 0] = dir
  const a = from.getBoundingClientRect()
  const ax = a.left + a.width / 2
  const ay = a.top + a.height / 2
  let best: HTMLElement | undefined
  let bestScore = Infinity
  for (const option of options) {
    if (option === from) continue
    const b = option.getBoundingClientRect()
    const along = (b.left + b.width / 2 - ax) * dx + (b.top + b.height / 2 - ay) * dy
    if (along <= 1) continue
    const across = Math.abs((b.left + b.width / 2 - ax) * dy + (b.top + b.height / 2 - ay) * dx)
    const score = along + across * 3
    if (score < bestScore) {
      bestScore = score
      best = option
    }
  }
  // En una fila, al llegar al final se vuelve al principio (como los radios nativos).
  if (!best && dy === 0) {
    const index = options.indexOf(from)
    best = options[(index + dx + options.length) % options.length]
  }
  return best
}

interface ChoiceOptionProps extends Omit<
  ComponentProps<'button'>,
  'value' | 'onChange' | 'children'
> {
  value: string
  /** Contenido según si está elegida (para cambiar peso, color, icono…). */
  children?: ReactNode | ((selected: boolean) => ReactNode)
}

/**
 * Una opción de `ChoiceGroup`. Sin fondo propio al elegirla: lo marca el cristal.
 * Para el aspecto de "elegida" usa `data-highlighted:` (sigue al cristal al arrastrarlo)
 * o el argumento de `children` si es una función.
 */
export function ChoiceOption({ value, children, className, onClick, ...props }: ChoiceOptionProps) {
  const group = use(Context)
  if (!group) throw new Error('ChoiceOption debe ir dentro de un ChoiceGroup')
  const selected = group.value === value
  const highlighted = group.highlighted === value
  // Un único punto de tabulación (la elegida); sin ninguna elegida, todas lo son.
  const tabbable = selected || group.value === ''
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      tabIndex={tabbable ? 0 : -1}
      {...{ [GLASS_KEY_ATTR]: value }}
      data-highlighted={highlighted ? '' : undefined}
      data-glass-dragging={group.dragging ? '' : undefined}
      {...props}
      onClick={(event) => {
        group.select(value)
        onClick?.(event)
      }}
      className={cn(
        'cursor-pointer',
        // La elegida se agarra: en táctil, la pulsación larga no debe desplazar la página.
        selected && 'touch-none [-webkit-touch-callout:none]',
        className,
      )}
    >
      {typeof children === 'function' ? children(highlighted) : children}
    </button>
  )
}

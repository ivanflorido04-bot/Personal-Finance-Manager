import {
  animate,
  motion,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react'
import { type CSSProperties, useEffect, useId, useMemo, useState } from 'react'

import { capsuleDisplacementUrl, supportsBackdropRefraction } from '@/lib/liquidGlass'

/** Posición y tamaño de la cápsula, en px, dentro de su contenedor (`position: relative`). */
export interface GlassRect {
  x: MotionValue<number>
  y: MotionValue<number>
  width: MotionValue<number>
  height: MotionValue<number>
}

/** Intensidad de la refracción en reposo y con el cristal levantado (px). */
const REFRACTION = 4
const REFRACTION_LIFTED = 7

interface GlassCapsuleProps {
  values: GlassRect
  visible: boolean
  /** Pulsado o arrastrado: se separa del fondo y refracta algo más. */
  lifted?: boolean
  reduceMotion: boolean
  /** Radio de las esquinas en px; por defecto, cápsula completa. */
  radius?: number
  /** Color del matiz del cristal (cualquier color CSS); por defecto, el acento. */
  tint?: string
}

/**
 * Cápsula de cristal líquido: el indicador de selección común a toda la app
 * (barra lateral, pestañas y todos los `ChoiceGroup`).
 *
 * - Refracción real del contenido que tiene debajo (filtro SVG en `backdrop-filter`)
 *   en Chromium; en el resto de navegadores, cristal sin refracción.
 * - Al desplazarse se estira un poco en la dirección del movimiento y el brillo se
 *   desliza en sentido contrario, como un líquido con inercia.
 */
export function GlassCapsule({
  values,
  visible,
  lifted = false,
  reduceMotion,
  radius,
  tint,
}: GlassCapsuleProps) {
  const { x, y, width, height } = values
  const filterId = `glass-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [refraction] = useState(supportsBackdropRefraction)

  // Mapa de desplazamiento al tamaño exacto de la cápsula (se regenera si cambia).
  const [size, setSize] = useState(() => ({
    w: Math.round(width.get()),
    h: Math.round(height.get()),
  }))
  const syncSize = () => {
    const w = Math.round(width.get())
    const h = Math.round(height.get())
    setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }))
  }
  useMotionValueEvent(width, 'change', syncSize)
  useMotionValueEvent(height, 'change', syncSize)
  const mapUrl = useMemo(
    () =>
      refraction && size.w > 0 && size.h > 0
        ? capsuleDisplacementUrl(size.w, size.h, radius === undefined ? {} : { radius })
        : null,
    [refraction, size.w, size.h, radius],
  )

  // Deformación por velocidad, en el eje del movimiento, suavizada con un muelle.
  const velocityX = useVelocity(x)
  const velocityY = useVelocity(y)
  const toStretch = (v: number) => (reduceMotion ? 0 : Math.min(Math.abs(v) / 3400, 0.1))
  const spring = { stiffness: 420, damping: 32, mass: 0.6 }
  const stretchX = useSpring(useTransform(velocityX, toStretch), spring)
  const stretchY = useSpring(useTransform(velocityY, toStretch), spring)
  const liftAmount = useMotionValue(0)
  useEffect(() => {
    const controls = animate(liftAmount, lifted ? 1 : 0, {
      type: 'spring',
      bounce: 0.3,
      visualDuration: reduceMotion ? 0 : 0.28,
    })
    return () => {
      controls.stop()
    }
  }, [lifted, liftAmount, reduceMotion])
  const scaleX = useTransform(
    [stretchX, stretchY, liftAmount],
    ([sx = 0, sy = 0, l = 0]: number[]) => 1 + sx - sy * 0.32 + l * 0.035,
  )
  const scaleY = useTransform(
    [stretchX, stretchY, liftAmount],
    ([sx = 0, sy = 0, l = 0]: number[]) => 1 + sy - sx * 0.32 + l * 0.06,
  )
  // El brillo se queda atrás respecto al movimiento.
  const lag = (v: number) => (reduceMotion ? 0 : Math.max(-7, Math.min(7, -v / 140)))
  const sheenX = useTransform(velocityX, lag)
  const sheenY = useTransform(velocityY, lag)

  const scale = lifted ? REFRACTION_LIFTED : REFRACTION
  const backdrop = mapUrl ? `url(#${filterId})` : 'saturate(1.6) brightness(1.03)'
  const glassStyle = {
    ...(radius === undefined ? {} : { borderRadius: radius }),
    ...(tint === undefined ? {} : { '--glass-color': tint }),
  } as CSSProperties

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-10"
      style={{ x, y, width, height }}
      initial={false}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
    >
      {mapUrl && (
        <svg className="absolute size-0" aria-hidden focusable="false">
          <filter
            id={filterId}
            x="0"
            y="0"
            width={size.w}
            height={size.h}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={mapUrl}
              x="0"
              y="0"
              width={size.w}
              height={size.h}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={scale * 2}
              xChannelSelector="R"
              yChannelSelector="G"
              result="refracted"
            />
            <feColorMatrix in="refracted" type="saturate" values="1.18" />
          </filter>
        </svg>
      )}
      <motion.div
        className="liquid-glass"
        data-lifted={lifted || undefined}
        style={{
          ...glassStyle,
          scaleX,
          scaleY,
          backdropFilter: backdrop,
          WebkitBackdropFilter: backdrop,
        }}
      >
        <motion.span className="liquid-glass-sheen" style={{ x: sheenX, y: sheenY }} />
      </motion.div>
    </motion.div>
  )
}

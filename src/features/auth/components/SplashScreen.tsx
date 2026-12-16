import { CloudOff } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

import { BrandMark } from '@/components/layout'
import { Button } from '@/components/ui'

interface SplashScreenProps {
  /** Sin conexión y sin datos guardados: se ofrece reintentar. */
  failed?: boolean
  onRetry?: () => void
  onSignOut?: () => void
}

/** Pantalla mínima mientras se comprueba la sesión o se descargan los datos. */
export function SplashScreen({ failed = false, onRetry, onSignOut }: SplashScreenProps) {
  const reduce = useReducedMotion()
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <motion.div
        initial={reduce ? false : { opacity: 0, scale: 0.92 }}
        animate={
          reduce || failed ? { opacity: 1, scale: 1 } : { opacity: [0.55, 1, 0.55], scale: 1 }
        }
        transition={
          failed || reduce
            ? { duration: 0.3 }
            : {
                opacity: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
                scale: { duration: 0.4 },
              }
        }
      >
        <BrandMark className="size-16 rounded-[18px] [&_svg]:size-8" />
      </motion.div>
      <span className="sr-only" role="status">
        {failed ? 'No se han podido cargar tus datos' : 'Cargando'}
      </span>
      {failed && (
        <div className="mt-8 max-w-xs animate-[fade-up_300ms_var(--ease-ios)]">
          <p className="flex items-center justify-center gap-2 text-[17px] font-semibold">
            <CloudOff className="size-5 text-label-2" /> Sin conexión
          </p>
          <p className="mt-1.5 text-[15px] text-pretty text-label-2">
            No hemos podido descargar tus datos. Revisa tu conexión e inténtalo de nuevo.
          </p>
          <div className="mt-6 space-y-2">
            <Button size="lg" fullWidth onClick={onRetry}>
              Reintentar
            </Button>
            <Button variant="plain" size="sm" onClick={onSignOut}>
              Cerrar sesión
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

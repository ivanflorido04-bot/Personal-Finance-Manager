import { CircleAlert, CircleCheck } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import { springSoft } from '@/lib/motion'

import { useToastStore } from './toast-store'

/** Capa donde aparecen los toasts. Se monta una sola vez en la app. */
export function Toaster() {
  const current = useToastStore((s) => s.current)
  const dismiss = useToastStore((s) => s.dismiss)
  const reduceMotion = useReducedMotion()

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[60] flex justify-center px-4 md:top-auto md:bottom-6"
    >
      <AnimatePresence>
        {current && (
          <motion.button
            key={current.id}
            type="button"
            role="status"
            onClick={() => {
              dismiss(current.id)
            }}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }}
            transition={springSoft}
            className="pointer-events-auto flex cursor-pointer items-center gap-2.5 rounded-full glass py-2.5 pr-5 pl-3.5 text-[14px] font-medium text-label"
          >
            {current.tone === 'success' ? (
              <CircleCheck className="size-[18px] text-green" strokeWidth={2.25} />
            ) : (
              <CircleAlert className="size-[18px] text-red" strokeWidth={2.25} />
            )}
            {current.text}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

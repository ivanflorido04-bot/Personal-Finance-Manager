import { CircleAlert } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import { easeIOS } from '@/lib/motion'

/** Mensaje de error del formulario, que aparece desplegándose sin que el resto salte. */
export function FormError({ message }: { message: string | null }) {
  const reduce = Boolean(useReducedMotion())
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.div
          key={message}
          role="alert"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.26, ease: easeIOS }}
          className="overflow-hidden"
        >
          <p className="flex items-start gap-2.5 rounded-[14px] bg-red/10 px-3.5 py-3 text-[14px] text-red">
            <CircleAlert className="mt-px size-[18px] shrink-0" strokeWidth={2.25} />
            {message}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

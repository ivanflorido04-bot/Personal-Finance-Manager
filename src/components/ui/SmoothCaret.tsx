import { useEffect } from 'react'

import { startSmoothCaret } from '@/lib/smoothCaret'

/** Activa el cursor de escritura con parpadeo suave en todos los campos de texto. */
export function SmoothCaret() {
  useEffect(() => startSmoothCaret(), [])
  return null
}

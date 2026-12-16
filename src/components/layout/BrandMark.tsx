import { Wallet } from 'lucide-react'

import { cn } from '@/lib/cn'

/** Marca de la app: un cuadrado de tinta con el icono, sin degradados de colores. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center bg-label text-bg shadow-[inset_0_1px_0_rgb(255_255_255/0.18)]',
        className,
      )}
    >
      <Wallet strokeWidth={2.1} />
    </span>
  )
}

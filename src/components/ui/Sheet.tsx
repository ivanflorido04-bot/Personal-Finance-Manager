import { X } from 'lucide-react'
import { type FocusEvent, type ReactNode } from 'react'
import { Drawer } from 'vaul'

import { useKeyboardInset } from '@/hooks/useKeyboardInset'
import { cn } from '@/lib/cn'

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  className?: string
}

/**
 * Hoja que sube desde abajo, como las de iOS. Se cierra arrastrando, con Esc o con la X.
 * En escritorio flota separada del borde inferior. Con el teclado en pantalla sube por
 * encima de él y el campo con el foco se desplaza para quedar a la vista.
 */
export function Sheet({ open, onOpenChange, title, description, children, className }: SheetProps) {
  const keyboard = useKeyboardInset(open)

  const revealField = (event: FocusEvent<HTMLElement>) => {
    const field = event.target
    if (!field.matches('input, textarea, select, [contenteditable="true"]')) return
    // Tras abrirse el teclado (y recolocarse la hoja), el campo se lleva a la vista.
    setTimeout(() => {
      field.scrollIntoView({ block: 'nearest' })
    }, 300)
  }

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/30 dark:bg-black/60" />
        <Drawer.Content
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-[520px] flex-col',
            'rounded-t-[32px] bg-bg shadow-float outline-none sm:bottom-6 sm:rounded-[32px]',
            keyboard.inset > 0 && 'sm:bottom-0',
            className,
          )}
          style={
            keyboard.inset > 0
              ? { bottom: keyboard.inset, maxHeight: keyboard.visibleHeight - 12 }
              : undefined
          }
          onFocus={revealField}
        >
          <div
            className="mx-auto mt-2.5 h-[5px] w-9 shrink-0 rounded-full bg-label-3/50"
            aria-hidden
          />
          <header className="flex items-start justify-between gap-4 px-6 pt-4 pb-2">
            <div className="min-w-0">
              <Drawer.Title className="text-[20px] leading-tight font-semibold tracking-[-0.025em]">
                {title}
              </Drawer.Title>
              <Drawer.Description
                className={cn(
                  'mt-1 text-[14px] text-pretty text-label-2',
                  !description && 'sr-only',
                )}
              >
                {description ?? title}
              </Drawer.Description>
            </div>
            <Drawer.Close
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-fill-2 text-label-2 transition-[color,background-color,transform] duration-200 hover:bg-fill hover:text-label active:scale-90"
              aria-label="Cerrar"
            >
              <X className="size-4" strokeWidth={2.5} />
            </Drawer.Close>
          </header>
          <div className="animate-[fade-up_480ms_var(--ease-out-soft)_80ms_both] [scroll-padding-block:1rem] overflow-y-auto px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

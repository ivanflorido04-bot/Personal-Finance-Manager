import { X } from 'lucide-react'
import { type ReactNode } from 'react'
import { Drawer } from 'vaul'

import { cn } from '@/lib/cn'

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  className?: string
}

/** Hoja que sube desde abajo, como las de iOS. Se cierra arrastrando, con Esc o con la X. */
export function Sheet({ open, onOpenChange, title, description, children, className }: SheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <Drawer.Content
          aria-describedby={description ? undefined : undefined}
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-[520px] flex-col',
            'rounded-t-[28px] bg-bg outline-none sm:bottom-4 sm:rounded-[28px]',
            className,
          )}
        >
          <div
            className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-label-3/60"
            aria-hidden
          />
          <header className="flex items-start justify-between gap-4 px-5 pt-3 pb-2">
            <div>
              <Drawer.Title className="text-[20px] font-bold tracking-tight">{title}</Drawer.Title>
              <Drawer.Description
                className={cn('text-[14px] text-label-2', !description && 'sr-only')}
              >
                {description ?? title}
              </Drawer.Description>
            </div>
            <Drawer.Close
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-fill text-label-2 transition-colors hover:text-label"
              aria-label="Cerrar"
            >
              <X className="size-4" strokeWidth={2.5} />
            </Drawer.Close>
          </header>
          <div className="overflow-y-auto px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

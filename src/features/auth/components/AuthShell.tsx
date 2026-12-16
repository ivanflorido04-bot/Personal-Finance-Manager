import { type ReactNode } from 'react'

import { BrandMark } from '@/components/layout'
import { Stagger, StaggerItem } from '@/components/ui'
import { APP_NAME } from '@/lib/brand'

interface AuthShellProps {
  title: string
  subtitle?: ReactNode
  children: ReactNode
}

/** Marco común de las pantallas de acceso: mismo fondo, marca y tipografía que la bienvenida. */
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_oklab,var(--accent)_12%,transparent),transparent)]"
      />
      <Stagger className="relative w-full max-w-md">
        <StaggerItem>
          <div className="mb-8 flex items-center gap-3">
            <BrandMark className="size-12 rounded-[14px] [&_svg]:size-6" />
            <span className="text-[22px] font-semibold tracking-[-0.03em]">{APP_NAME}</span>
          </div>
          <h1 className="text-[36px] leading-[1.05] font-semibold tracking-[-0.04em] text-balance">
            {title}
          </h1>
          {subtitle && <p className="mt-3 text-[17px] text-pretty text-label-2">{subtitle}</p>}
        </StaggerItem>
        {children}
      </Stagger>
    </div>
  )
}

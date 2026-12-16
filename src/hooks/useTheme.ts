import { useEffect } from 'react'

import { useFinanceStore } from '@/store'

const THEME_COLORS = { light: '#f4f4f2', dark: '#09090b' } as const

/** Aplica el tema elegido (o el del sistema) a <html> y lo sigue si el sistema cambia. */
export function useApplyTheme() {
  const preference = useFinanceStore((s) => s.settings.theme)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = preference === 'dark' || (preference === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? THEME_COLORS.dark : THEME_COLORS.light)
    }
    apply()
    media.addEventListener('change', apply)
    return () => {
      media.removeEventListener('change', apply)
    }
  }, [preference])
}

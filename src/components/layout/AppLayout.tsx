import { motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'

import { durations, easeOutSoft } from '@/lib/motion'

import { ProfileButton } from './ProfileButton'
import { Sidebar } from './Sidebar'
import { TabBar } from './TabBar'

export function AppLayout() {
  const { pathname } = useLocation()
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <main className="min-w-0 flex-1">
        <motion.div
          key={pathname}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: durations.base, ease: easeOutSoft }}
          className="mx-auto w-full max-w-[1080px] px-5 pt-[calc(max(0.75rem,env(safe-area-inset-top))+3.75rem)] pb-[calc(9rem+env(safe-area-inset-bottom))] min-[1180px]:pt-14 md:px-10 md:pt-[4.75rem] md:pb-20"
        >
          <Outlet />
        </motion.div>
      </main>
      <ProfileButton className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-4 z-[46] md:hidden" />
      <TabBar />
    </div>
  )
}

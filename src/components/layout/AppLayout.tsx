import { motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'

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
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
          className="mx-auto w-full max-w-[1040px] px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-32 md:px-10 md:pt-12 md:pb-16"
        >
          <Outlet />
        </motion.div>
      </main>
      <TabBar />
    </div>
  )
}

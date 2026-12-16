import { useEffect } from 'react'

import { toast } from '@/components/ui'
import { formatMoney } from '@/lib/money'
import { RouterProvider } from 'react-router'

import { router } from '@/app/router'
import { signOut, SplashScreen } from '@/features/auth'
import { OnboardingScreen } from '@/features/onboarding'
import { startSync, stopSync, useSyncStore } from '@/services/sync'
import { useFinanceStore } from '@/store'

/** La app con la sesión iniciada: descarga los datos de la cuenta y los mantiene al día. */
export function SignedInApp({ userId }: { userId: string }) {
  const ready = useSyncStore((s) => s.ready)
  const failed = useSyncStore((s) => s.failed)
  const onboarded = useFinanceStore((s) => s.profile !== null)

  useEffect(() => {
    void startSync(userId)
    return () => {
      stopSync()
    }
  }, [userId])

  // Apunta los gastos recurrentes que tocan: al abrir y cada vez que se vuelve a la app.
  useEffect(() => {
    if (!ready || !onboarded) return
    const run = () => {
      const added = useFinanceStore.getState().processRecurring()
      const [first] = added
      if (added.length === 1 && first)
        toast(`${first.note} apuntado · −${formatMoney(first.amount)}`)
      else if (added.length > 1) toast(`${added.length} gastos fijos apuntados`)
    }
    run()
    const onVisible = () => {
      if (document.visibilityState === 'visible') run()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [ready, onboarded])

  if (!ready) {
    return (
      <SplashScreen
        failed={failed}
        onRetry={() => void startSync(userId)}
        onSignOut={() => void signOut({ force: true })}
      />
    )
  }

  return onboarded ? <RouterProvider router={router} /> : <OnboardingScreen />
}

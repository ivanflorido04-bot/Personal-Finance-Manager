import { useEffect } from 'react'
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

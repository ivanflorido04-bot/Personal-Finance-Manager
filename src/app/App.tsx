import { RouterProvider } from 'react-router'

import { router } from '@/app/router'
import { SmoothCaret, Toaster } from '@/components/ui'
import { OnboardingScreen } from '@/features/onboarding'
import { useApplyTheme } from '@/hooks/useTheme'
import { useFinanceStore } from '@/store'

export function App() {
  useApplyTheme()
  const onboarded = useFinanceStore((s) => s.profile !== null)
  return (
    <>
      {onboarded ? <RouterProvider router={router} /> : <OnboardingScreen />}
      <Toaster />
      <SmoothCaret />
    </>
  )
}

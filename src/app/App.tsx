import { useEffect } from 'react'

import { SmoothCaret, Toaster } from '@/components/ui'
import {
  AuthScreen,
  initAuth,
  ResetPasswordScreen,
  SplashScreen,
  useAuthStore,
} from '@/features/auth'
import { useApplyTheme } from '@/hooks/useTheme'

import { SignedInApp } from './SignedInApp'

export function App() {
  useApplyTheme()
  useEffect(() => {
    initAuth()
  }, [])

  const status = useAuthStore((s) => s.status)
  const userId = useAuthStore((s) => s.user?.id)

  return (
    <>
      {status === 'loading' && <SplashScreen />}
      {status === 'signedOut' && <AuthScreen />}
      {status === 'recovery' && <ResetPasswordScreen />}
      {status === 'signedIn' && userId && <SignedInApp key={userId} userId={userId} />}
      <Toaster />
      <SmoothCaret />
    </>
  )
}

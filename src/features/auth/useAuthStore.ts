import { type User } from '@supabase/supabase-js'
import { create } from 'zustand'

import { supabase } from '@/lib/supabase'

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn' | 'recovery'

interface AuthState {
  status: AuthStatus
  user: User | null
}

export const useAuthStore = create<AuthState>(() => ({ status: 'loading', user: null }))

let started = false

/** Escucha la sesión de Supabase (también los enlaces de los correos). Una sola vez. */
export function initAuth() {
  if (started) return
  started = true

  supabase.auth.onAuthStateChange((event, session) => {
    // Sin llamadas a Supabase aquí dentro: solo se actualiza el estado.
    if (event === 'PASSWORD_RECOVERY') {
      useAuthStore.setState({ status: 'recovery', user: session?.user ?? null })
      return
    }
    if (useAuthStore.getState().status === 'recovery' && event !== 'SIGNED_OUT') {
      useAuthStore.setState({ user: session?.user ?? null })
      return
    }
    useAuthStore.setState({
      status: session ? 'signedIn' : 'signedOut',
      user: session?.user ?? null,
    })
  })
}

/** Sale del modo "nueva contraseña" y entra en la app con la sesión ya iniciada. */
export function finishRecovery() {
  const { user } = useAuthStore.getState()
  useAuthStore.setState({ status: user ? 'signedIn' : 'signedOut' })
}

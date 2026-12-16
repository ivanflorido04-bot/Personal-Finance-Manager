import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { App } from '@/app/App'
import type * as AuthStoreModule from '@/features/auth/useAuthStore'
import type * as SyncModule from '@/services/sync'
import { useAuthStore } from '@/features/auth'
import { useFinanceStore } from '@/store'

vi.mock('@/features/auth/useAuthStore', async (importOriginal) => {
  const original = await importOriginal<typeof AuthStoreModule>()
  return { ...original, initAuth: vi.fn() }
})

vi.mock('@/services/sync', async (importOriginal) => {
  const original = await importOriginal<typeof SyncModule>()
  return {
    ...original,
    startSync: vi.fn(() => {
      original.useSyncStore.setState({ ready: true, status: 'idle' })
      return Promise.resolve()
    }),
    stopSync: vi.fn(),
  }
})

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    useFinanceStore.setState({
      profile: null,
      transactions: [],
      goals: [],
      contributions: [],
      planned: [],
    })
  })

  it('sin sesión muestra la pantalla de acceso', () => {
    useAuthStore.setState({ status: 'signedOut', user: null })
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Bienvenido de nuevo')
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })

  it('valida el formulario de acceso antes de enviarlo', async () => {
    useAuthStore.setState({ status: 'signedOut', user: null })
    render(<App />)
    await userEvent.type(screen.getByLabelText('Email'), 'no-es-un-email')
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(await screen.findByText('Escribe un email válido')).toBeInTheDocument()
    expect(screen.getByText('Escribe tu contraseña')).toBeInTheDocument()
  })

  it('con sesión y sin perfil pide nombre y saldo, y después muestra el inicio', async () => {
    useAuthStore.setState({
      status: 'signedIn',
      user: { id: 'u1', email: 'ivan@example.com' } as never,
    })
    render(<App />)

    await userEvent.type(await screen.findByLabelText('Tu nombre'), 'Iván')
    await userEvent.type(screen.getByLabelText('¿Cuánto dinero tienes ahora?'), '1250,50')
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }))

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Iván')
    expect(screen.getAllByText('Saldo inicial').length).toBeGreaterThan(0)
  })
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { App } from '@/app/App'
import { useFinanceStore } from '@/store'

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

  it('pide nombre y saldo la primera vez y después muestra el inicio con ese dinero', async () => {
    render(<App />)

    await userEvent.type(screen.getByLabelText('Tu nombre'), 'Iván')
    await userEvent.type(screen.getByLabelText('¿Cuánto dinero tienes ahora?'), '1250,50')
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }))

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Iván')
    expect(screen.getByLabelText(/1\.250,50/)).toBeInTheDocument()
    expect(screen.getByText('Saldo inicial')).toBeInTheDocument()
  })
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { AppLayout } from './AppLayout'

function renderLayout() {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <AppLayout />,
        children: [
          { index: true, element: <h1>Inicio</h1> },
          { path: 'planes', element: <h1>Planes</h1> },
        ],
      },
    ],
    { initialEntries: ['/'] },
  )
  render(<RouterProvider router={router} />)
}

// En jsdom no hay ratón (matchMedia no coincide): se comporta como en una pantalla táctil.
describe('Sidebar (táctil)', () => {
  it('empieza oculta y el botón la abre y la cierra', async () => {
    renderLayout()
    const button = screen.getByRole('button', { name: 'Abrir menú' })
    const panel = document.getElementById('app-sidebar')

    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(panel).toHaveAttribute('inert')

    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAccessibleName('Cerrar menú')
    expect(panel).not.toHaveAttribute('inert')

    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('se cierra con Esc y devuelve el foco al botón', async () => {
    renderLayout()
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }))
    await userEvent.keyboard('{Escape}')

    const button = screen.getByRole('button', { name: 'Abrir menú' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
  })

  it('al elegir una sección navega y se cierra', async () => {
    renderLayout()
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }))
    const panel = document.getElementById('app-sidebar')
    if (!panel) throw new Error('falta la barra lateral')
    const link = Array.from(panel.querySelectorAll('a')).find((a) => a.textContent === 'Planes')
    if (!link) throw new Error('falta el enlace')
    await userEvent.click(link)

    expect(screen.getByRole('heading', { name: 'Planes' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})

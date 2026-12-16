import { act, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, vi } from 'vitest'

import { GLASS_KEY_ATTR } from '@/components/ui'

import { mainNav } from './navigation'
import { TabBar } from './TabBar'

/** Ancho de cada pestaña en el layout simulado (jsdom no calcula el layout). */
const TAB_WIDTH = 70
const TAB_HEIGHT = 52

function renderTabBar(initial = '/') {
  const router = createMemoryRouter(
    mainNav.map(({ to, label }) => ({
      path: to,
      element: (
        <>
          <h1>{label}</h1>
          <TabBar />
        </>
      ),
    })),
    { initialEntries: [initial] },
  )
  render(<RouterProvider router={router} />)
  return router
}

function tab(label: string) {
  const nav = screen.getByRole('navigation', { name: 'Principal' })
  const link = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a')).find(
    (a) => a.textContent === label,
  )
  if (!link) throw new Error(`falta la pestaña ${label}`)
  return link
}

/** Centro en pantalla de la pestaña número `index`. */
function centre(index: number) {
  return { x: index * TAB_WIDTH + TAB_WIDTH / 2, y: TAB_HEIGHT / 2 }
}

function touch(
  type: 'pointerDown' | 'pointerMove' | 'pointerUp',
  target: Element | Window,
  x: number,
  y: number,
) {
  fireEvent[type](target, {
    pointerId: 1,
    pointerType: 'touch',
    button: 0,
    isPrimary: true,
    clientX: x,
    clientY: y,
  })
}

/** Desliza el dedo desde `from` hasta `to` en varios pasos, como haría un dedo real. */
function swipe(start: Element, from: { x: number; y: number }, to: { x: number; y: number }) {
  touch('pointerDown', start, from.x, from.y)
  const steps = 8
  for (let i = 1; i <= steps; i++) {
    act(() => {
      touch(
        'pointerMove',
        window,
        from.x + ((to.x - from.x) * i) / steps,
        from.y + ((to.y - from.y) * i) / steps,
      )
    })
  }
  act(() => {
    touch('pointerUp', window, to.x, to.y)
  })
}

describe('TabBar (arrastre con el dedo)', () => {
  const vibrate = vi.fn()

  beforeEach(() => {
    // Layout simulado: las pestañas, una al lado de otra en fila.
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.hasAttribute(GLASS_KEY_ATTR) ? TAB_WIDTH : 0
    })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.hasAttribute(GLASS_KEY_ATTR) ? TAB_HEIGHT : 0
    })
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      const index = mainNav.findIndex(({ to }) => to === this.getAttribute(GLASS_KEY_ATTR))
      const left = Math.max(index, 0) * TAB_WIDTH
      const width = index >= 0 ? TAB_WIDTH : 0
      const height = index >= 0 ? TAB_HEIGHT : 0
      return DOMRect.fromRect({ x: left, y: 0, width, height })
    })
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vibrate.mockReset()
    Reflect.deleteProperty(navigator, 'vibrate')
  })

  it('deslizar en horizontal desde la pestaña activa lleva a la pestaña que queda debajo', () => {
    const router = renderTabBar('/')
    swipe(tab('Inicio'), centre(0), centre(2))

    expect(router.state.location.pathname).toBe('/objetivos')
    expect(screen.getByRole('heading', { name: 'Objetivos' })).toBeInTheDocument()
    // Una vibración breve por cada pestaña de destino nueva (Movimientos y Objetivos).
    expect(vibrate).toHaveBeenCalledWith(8)
    expect(vibrate).toHaveBeenCalledTimes(2)
  })

  it('el clic que sigue a soltar no repite la navegación', () => {
    const router = renderTabBar('/')
    swipe(tab('Inicio'), centre(0), centre(1))
    expect(router.state.location.pathname).toBe('/movimientos')

    // El navegador puede emitir el clic sobre la pestaña de origen después del pointerup.
    act(() => {
      fireEvent.click(tab('Inicio'))
    })
    expect(router.state.location.pathname).toBe('/movimientos')
  })

  it('deslizar en vertical no arrastra el cristal ni cambia de pestaña', () => {
    const router = renderTabBar('/')
    const start = centre(0)
    swipe(tab('Inicio'), start, { x: start.x + 12, y: start.y - 120 })

    expect(router.state.location.pathname).toBe('/')
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('un toque en otra pestaña navega como siempre', () => {
    const router = renderTabBar('/')
    const link = tab('Planes')
    touch('pointerDown', link, centre(3).x, centre(3).y)
    touch('pointerUp', window, centre(3).x, centre(3).y)
    act(() => {
      fireEvent.click(link)
    })

    expect(router.state.location.pathname).toBe('/planes')
  })

  it('un toque en la pestaña activa no la abandona', () => {
    const router = renderTabBar('/movimientos')
    const link = tab('Movimientos')
    touch('pointerDown', link, centre(1).x, centre(1).y)
    touch('pointerMove', window, centre(1).x + 3, centre(1).y + 2)
    touch('pointerUp', window, centre(1).x + 3, centre(1).y + 2)
    act(() => {
      fireEvent.click(link)
    })

    expect(router.state.location.pathname).toBe('/movimientos')
  })

  it('la barra deja el scroll vertical al navegador y evita la selección de texto', () => {
    renderTabBar('/')
    const list = tab('Inicio').closest('ul')
    expect(list).toHaveClass('touch-pan-y', 'select-none')
    // Ninguna pestaña bloquea todos los gestos táctiles (eso impediría el scroll).
    expect(tab('Inicio')).not.toHaveClass('touch-none')
  })
})

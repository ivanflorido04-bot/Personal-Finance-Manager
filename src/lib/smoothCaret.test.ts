import { isSmoothCaretField, startSmoothCaret } from '@/lib/smoothCaret'

function input({
  type = 'text',
  readOnly = false,
  disabled = false,
}: { type?: string; readOnly?: boolean; disabled?: boolean } = {}) {
  const el = document.createElement('input')
  el.type = type
  el.readOnly = readOnly
  el.disabled = disabled
  return el
}

describe('isSmoothCaretField', () => {
  it('acepta campos de texto plano y textareas', () => {
    expect(isSmoothCaretField(input())).toBe(true)
    expect(isSmoothCaretField(input({ type: 'search' }))).toBe(true)
    expect(isSmoothCaretField(document.createElement('textarea'))).toBe(true)
  })

  it('deja el caret nativo en el resto', () => {
    for (const type of ['password', 'number', 'email', 'date', 'checkbox', 'file']) {
      expect(isSmoothCaretField(input({ type }))).toBe(false)
    }
    expect(isSmoothCaretField(input({ readOnly: true }))).toBe(false)
    expect(isSmoothCaretField(input({ disabled: true }))).toBe(false)
    expect(isSmoothCaretField(document.createElement('div'))).toBe(false)
    expect(isSmoothCaretField(null)).toBe(false)
  })
})

describe('startSmoothCaret', () => {
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

  beforeEach(() => {
    vi.stubGlobal('CSS', { supports: () => true })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sin soporte de caret-color no toca nada (se usa el caret nativo)', () => {
    vi.stubGlobal('CSS', { supports: () => false })
    const stop = startSmoothCaret()
    const field = input()
    document.body.appendChild(field)
    field.focus()

    expect(document.querySelector('.smooth-caret')).toBeNull()
    expect(field.hasAttribute('data-smooth-caret')).toBe(false)

    stop()
    field.remove()
  })

  it('oculta el caret nativo del campo enfocado y lo devuelve al seleccionar texto', async () => {
    const stop = startSmoothCaret()
    const field = input()
    field.value = 'hola'
    document.body.appendChild(field)
    field.focus()
    field.setSelectionRange(2, 2)
    await nextFrame()

    expect(document.querySelector('.smooth-caret')).toHaveAttribute('aria-hidden', 'true')
    expect(field).toHaveAttribute('data-smooth-caret')

    field.setSelectionRange(0, 4)
    await nextFrame()
    expect(field).not.toHaveAttribute('data-smooth-caret')

    field.blur()
    await nextFrame()
    expect(field).not.toHaveAttribute('data-smooth-caret')

    stop()
    expect(document.querySelector('.smooth-caret')).toBeNull()
    field.remove()
  })
})

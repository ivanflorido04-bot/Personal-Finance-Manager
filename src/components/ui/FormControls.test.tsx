import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { Field, Input, Select } from '@/components/ui'

// jsdom no implementa scrollIntoView (la lista lo usa para mostrar la opción activa).
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

const options = [
  { value: 'a', label: 'Ahorro' },
  { value: 'b', label: 'Bicicleta' },
  { value: 'c', label: 'Coche' },
]

function DateForm({ onSubmit }: { onSubmit: (values: { date: string }) => void }) {
  const { register, handleSubmit } = useForm({ defaultValues: { date: '2026-03-10' } })
  return (
    <form onSubmit={(e) => void handleSubmit(onSubmit)(e)}>
      <Field label="Fecha">
        {(props) => <Input type="date" {...props} {...register('date')} />}
      </Field>
      <button type="submit">Guardar</button>
    </form>
  )
}

function SelectForm({ onSubmit }: { onSubmit: (values: { goal: string }) => void }) {
  const { register, handleSubmit } = useForm({ defaultValues: { goal: 'b' } })
  return (
    <form onSubmit={(e) => void handleSubmit(onSubmit)(e)}>
      <Field label="Objetivo">
        {(props) => <Select options={options} {...props} {...register('goal')} />}
      </Field>
      <button type="submit">Guardar</button>
    </form>
  )
}

describe('selector de fecha', () => {
  it('muestra el valor por defecto del formulario y guarda el día elegido', async () => {
    const onSubmit = vi.fn()
    render(<DateForm onSubmit={onSubmit} />)
    const trigger = screen.getByLabelText('Fecha')

    expect(trigger).toHaveValue('10 mar')
    await userEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('grid', { name: 'Marzo 2026' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /^Viernes, 20 de marzo/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(onSubmit).toHaveBeenCalledWith({ date: '2026-03-20' }, expect.anything())
    expect(trigger).toHaveValue('20 mar')
  })

  it('se maneja con el teclado y Esc lo pliega sin salir del campo', async () => {
    const onSubmit = vi.fn()
    const onDocumentEscape = vi.fn()
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') onDocumentEscape()
    })
    render(<DateForm onSubmit={onSubmit} />)
    const trigger = screen.getByLabelText('Fecha')

    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(document.activeElement).toHaveAttribute('data-date', '2026-03-10')
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{Enter}')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(onSubmit).toHaveBeenCalledWith({ date: '2026-03-18' }, expect.anything())

    await userEvent.click(trigger)
    await userEvent.keyboard('{Escape}')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
    expect(onDocumentEscape).not.toHaveBeenCalled()
  })
})

describe('desplegable', () => {
  it('con register: muestra el valor por defecto y guarda la opción elegida con el teclado', async () => {
    const onSubmit = vi.fn()
    render(<SelectForm onSubmit={onSubmit} />)
    const trigger = screen.getByLabelText('Objetivo')

    expect(trigger).toHaveTextContent('Bicicleta')
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Bicicleta' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(trigger).toHaveTextContent('Coche')
    expect(trigger).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(onSubmit).toHaveBeenCalledWith({ goal: 'c' }, expect.anything())
  })

  it('controlado: avisa con onChange y refleja el valor del estado', async () => {
    function Controlled() {
      const [value, setValue] = useState('a')
      return (
        <>
          <Select
            aria-label="Mes"
            options={options}
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
            }}
          />
          <output>{value}</output>
        </>
      )
    }
    render(<Controlled />)
    const trigger = screen.getByRole('button', { name: 'Mes' })

    await userEvent.click(trigger)
    await userEvent.click(screen.getByRole('option', { name: 'Coche' }))

    expect(screen.getByRole('status')).toHaveTextContent('c')
    expect(trigger).toHaveTextContent('Coche')
  })
})

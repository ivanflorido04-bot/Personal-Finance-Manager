import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { AmountInput, DecimalInput } from '@/components/ui'

describe('campos de importe', () => {
  it.each([
    ['AmountInput', AmountInput],
    ['DecimalInput', DecimalInput],
  ])('%s solo acepta cifras, punto y coma', async (_, Component) => {
    const onChange = vi.fn()
    render(<Component aria-label="Importe" onChange={onChange} />)
    const input = screen.getByLabelText<HTMLInputElement>('Importe')

    await userEvent.type(input, '1a2.5b0,7e5x9')

    expect(input).toHaveValue('12.50,75')
    expect(onChange).toHaveBeenCalled()
    expect(input).toHaveAttribute('inputmode', 'decimal')
  })

  it('permite borrar y corregir decimales a medio escribir', async () => {
    render(<AmountInput aria-label="Importe" />)
    const input = screen.getByLabelText<HTMLInputElement>('Importe')

    await userEvent.type(input, '12,')
    expect(input).toHaveValue('12,')
    await userEvent.type(input, '5{backspace}9')
    expect(input).toHaveValue('12,9')
  })

  it('limpia lo que se pega', async () => {
    render(<AmountInput aria-label="Importe" />)
    const input = screen.getByLabelText<HTMLInputElement>('Importe')

    input.focus()
    await userEvent.paste('Total: 1.250,99 €')

    expect(input).toHaveValue('1.250,99')
  })
})

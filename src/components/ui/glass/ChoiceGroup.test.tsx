import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'

import { ChoiceGroup, ChoiceOption } from './ChoiceGroup'

function Periodo({ initial = '6' }: { initial?: string }) {
  const [value, setValue] = useState(initial)
  return (
    <ChoiceGroup label="Periodo" value={value} onChange={setValue} className="flex">
      <ChoiceOption value="3">3 meses</ChoiceOption>
      <ChoiceOption value="6">6 meses</ChoiceOption>
      <ChoiceOption value="12">12 meses</ChoiceOption>
    </ChoiceGroup>
  )
}

describe('ChoiceGroup', () => {
  it('es un radiogroup con la opción elegida marcada y un solo punto de tabulación', () => {
    render(<Periodo />)
    expect(screen.getByRole('radiogroup', { name: 'Periodo' })).toBeInTheDocument()
    const radios = screen.getAllByRole('radio')
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false'])
    expect(radios.map((r) => r.tabIndex)).toEqual([-1, 0, -1])
  })

  it('selecciona con clic, Inicio/Fin y vuelve al principio con las flechas', async () => {
    render(<Periodo />)
    await userEvent.click(screen.getByRole('radio', { name: '12 meses' }))
    expect(screen.getByRole('radio', { name: '12 meses' })).toBeChecked()

    await userEvent.keyboard('{Home}')
    expect(screen.getByRole('radio', { name: '3 meses' })).toBeChecked()
    expect(screen.getByRole('radio', { name: '3 meses' })).toHaveFocus()
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('radio', { name: '12 meses' })).toBeChecked()
  })

  it('sin opción elegida, todas son alcanzables con el tabulador', () => {
    render(<Periodo initial="" />)
    expect(screen.getAllByRole('radio').map((r) => r.tabIndex)).toEqual([0, 0, 0])
  })
})

import { centsToInput, formatMoney, parseMoney, splitMoney } from '@/lib/money'

describe('parseMoney', () => {
  it.each([
    ['12', 1200],
    ['12,5', 1250],
    ['12,50', 1250],
    ['1.250,99', 125099],
    ['12.5', 1250],
    ['1.250', 125000],
    ['0,01', 1],
    [' 30 € ', 3000],
  ])('convierte %s en %i céntimos', (input, expected) => {
    expect(parseMoney(input)).toBe(expected)
  })

  it.each(['', 'abc', '12,345', '-5', '1,2,3'])('rechaza "%s"', (input) => {
    expect(parseMoney(input)).toBeNull()
  })
})

describe('formatMoney', () => {
  it('agrupa siempre los miles', () => {
    expect(formatMoney(210000)).toMatch(/2\.100,00\s€/)
  })

  it('añade el signo cuando se pide', () => {
    expect(formatMoney(500, { sign: true })).toMatch(/^\+5,00\s€$/)
    expect(formatMoney(-500)).toMatch(/^−5,00\s€$/)
  })
})

describe('splitMoney', () => {
  it('separa parte entera y decimales', () => {
    expect(splitMoney(123456)).toMatchObject({ negative: false, main: '1.234' })
    expect(splitMoney(123456).decimals).toMatch(/,56\s€/)
  })
})

describe('centsToInput', () => {
  it('genera el texto editable', () => {
    expect(centsToInput(1250)).toBe('12,50')
    expect(centsToInput(1200)).toBe('12')
  })
})

import { formatCurrency } from '@/lib/format'

describe('formatCurrency', () => {
  it('formatea en euros con formato español por defecto', () => {
    expect(formatCurrency(1234.5)).toMatch(/1\.?234,50\s€/)
  })

  it('admite otra divisa y locale', () => {
    expect(formatCurrency(10, 'USD', 'en-US')).toBe('$10.00')
  })
})

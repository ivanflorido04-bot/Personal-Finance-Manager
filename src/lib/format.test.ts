import { formatPercent } from '@/lib/format'

describe('formatPercent', () => {
  it('formatea en español', () => {
    expect(formatPercent(0.256)).toMatch(/26\s%/)
    expect(formatPercent(0.256, 1)).toMatch(/25,6\s%/)
  })
})

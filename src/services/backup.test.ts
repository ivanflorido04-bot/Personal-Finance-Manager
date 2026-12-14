import { parseBackup } from '@/services/backup'
import { emptyData } from '@/store'

const file = (content: string) => new File([content], 'copia.json', { type: 'application/json' })

describe('parseBackup', () => {
  it('acepta una copia válida', async () => {
    const backup = {
      app: 'personal-finance-manager',
      version: 1,
      exportedAt: '2026-12-14T10:00:00Z',
      data: emptyData,
    }
    await expect(parseBackup(file(JSON.stringify(backup)))).resolves.toEqual({
      ok: true,
      data: emptyData,
    })
  })

  it('rechaza archivos que no son JSON', async () => {
    await expect(parseBackup(file('hola'))).resolves.toMatchObject({ ok: false })
  })

  it('rechaza JSON con otro formato', async () => {
    await expect(parseBackup(file(JSON.stringify({ foo: 1 })))).resolves.toMatchObject({
      ok: false,
    })
  })
})

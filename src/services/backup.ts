import { backupSchema, STORAGE_VERSION } from '@/store'
import { APP_NAME } from '@/lib/brand'
import { type FinanceData } from '@/types/models'

/** Descarga un archivo JSON con todos los datos. */
export function exportBackup(data: FinanceData) {
  const payload = {
    // Identificador interno del formato: se mantiene para poder importar copias antiguas.
    app: 'personal-finance-manager',
    version: STORAGE_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${APP_NAME.toLowerCase()}-copia-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

export type ParseResult = { ok: true; data: FinanceData } | { ok: false; error: string }

/** Lee y valida una copia de seguridad. Nunca importa datos con un formato inesperado. */
export async function parseBackup(file: File): Promise<ParseResult> {
  let json: unknown
  try {
    json = JSON.parse(await file.text())
  } catch {
    return { ok: false, error: 'El archivo no es una copia de seguridad válida.' }
  }
  const result = backupSchema.safeParse(json)
  if (!result.success) {
    return { ok: false, error: 'El archivo no tiene el formato de una copia de esta app.' }
  }
  if (result.data.version > STORAGE_VERSION) {
    return { ok: false, error: 'La copia es de una versión más nueva de la app.' }
  }
  return { ok: true, data: result.data.data }
}

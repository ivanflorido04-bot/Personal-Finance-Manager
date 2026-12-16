import { supabase } from '@/lib/supabase'
import { clearLocalAccountData, flush } from '@/services/sync'

/**
 * Cierra la sesión. Antes intenta enviar lo pendiente; si no hay conexión y quedan
 * cambios sin subir, devuelve `false` para poder avisar (salvo que se fuerce).
 */
export async function signOut({ force = false } = {}) {
  const synced = await flush().catch(() => false)
  if (!synced && !force) return false
  clearLocalAccountData()
  await supabase.auth.signOut({ scope: 'local' })
  return true
}

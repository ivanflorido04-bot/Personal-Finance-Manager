import { createClient } from '@supabase/supabase-js'

import { type Database } from './database.types'

/*
 * La URL y la clave "publishable" de Supabase son públicas por diseño: van en el
 * navegador de todos los usuarios. Lo que protege los datos son las políticas RLS
 * de la base de datos (cada usuario solo puede leer y escribir sus propias filas).
 * Se pueden sobrescribir con VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY.
 */
const url = import.meta.env.VITE_SUPABASE_URL ?? 'https://awxghgdfmvumkmbpxnuh.supabase.co'
const publishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_sltANlOfFLcpaVQkU82u7w_fg7khCnh'

export const supabase = createClient<Database>(url, publishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'pfm-auth',
  },
})

import { type AuthError } from '@supabase/supabase-js'

const messages: Record<string, string> = {
  invalid_credentials: 'El email o la contraseña no son correctos.',
  email_not_confirmed: 'Confirma tu email con el enlace que te enviamos antes de entrar.',
  user_already_exists: 'Ya existe una cuenta con este email. Prueba a iniciar sesión.',
  email_exists: 'Ya existe una cuenta con este email. Prueba a iniciar sesión.',
  weak_password: 'La contraseña es demasiado débil. Usa al menos 8 caracteres.',
  same_password: 'La nueva contraseña debe ser distinta de la anterior.',
  over_email_send_rate_limit:
    'Se han enviado demasiados correos. Espera un rato e inténtalo de nuevo.',
  over_request_rate_limit: 'Demasiados intentos seguidos. Espera un momento.',
  email_address_invalid: 'Ese email no parece válido.',
  signup_disabled: 'Ahora mismo no se pueden crear cuentas nuevas.',
  user_not_found: 'No hay ninguna cuenta con ese email.',
}

/** Traduce los errores de Supabase Auth a mensajes claros en español. */
export function authErrorMessage(error: AuthError | Error) {
  const code = 'code' in error && typeof error.code === 'string' ? error.code : undefined
  if (code && messages[code]) return messages[code]
  if (/fetch|network/i.test(error.message)) return 'No hay conexión. Revisa tu internet.'
  return 'Algo ha fallado. Inténtalo de nuevo en unos segundos.'
}

import type { AuthError } from '@supabase/supabase-js'

const MENSAJES_AUTH: Record<string, string> = {
  invalid_credentials: 'Correo o contraseña incorrectos.',
  email_not_confirmed: 'Todavía no confirmas tu correo. Revisa tu bandeja de entrada (y la carpeta de spam).',
  user_already_exists: 'Ya existe una cuenta con ese correo.',
  email_exists: 'Ya existe una cuenta con ese correo.',
  weak_password: 'La contraseña es muy débil. Usa al menos 8 caracteres y mezcla letras y números.',
  over_email_send_rate_limit: 'Enviamos demasiados correos seguidos. Espera unos minutos y vuelve a intentarlo.',
  over_request_rate_limit: 'Demasiados intentos. Espera un momento y vuelve a intentarlo.',
  validation_failed: 'Revisa los datos ingresados.',
}

/** Traduce un error de Supabase Auth a un mensaje para la persona. Decide por el código, no por el texto. */
export function mensajeAuth(error: AuthError | null | undefined): string | null {
  if (!error) return null
  if (error.code && MENSAJES_AUTH[error.code]) return MENSAJES_AUTH[error.code]
  if (error.name === 'AuthRetryableFetchError') return 'No hay conexión. Revisa tu señal o tu wifi.'
  return 'No pudimos completar la operación. Inténtalo de nuevo.'
}

// Códigos estables que levantan las funciones de la base (ver CLAUDE.md del repo). El mensaje
// que acompaña a cada uno ya viene en español y pensado para la persona.
const HINTS = new Set([
  'HORARIO_OCUPADO', 'NO_DISPONIBLE', 'FUERA_DE_PLAZO', 'LIMITE_RESERVAS', 'NO_ENCONTRADA',
  'SIN_PERMISO', 'SIN_UBICACION', 'TRANSICION_INVALIDA', 'SIN_SESION', 'NO_VIGENTE',
])

interface ErrorBase {
  message?: string
  hint?: string | null
  code?: string
}

/** Código estable de un error de la base, o null si no es uno de los nuestros. */
export function hintDe(error: unknown): string | null {
  const hint = (error as ErrorBase | null)?.hint
  return hint && HINTS.has(hint) ? hint : null
}

/** Mensaje para la persona a partir de un error de la base. Decide por el código, no por el texto. */
export function mensajeBase(error: unknown): string {
  const e = (error ?? {}) as ErrorBase
  if (hintDe(e)) return e.message ?? 'No se pudo completar la operación.'
  if (e.code === '42501') return 'Tienes que ingresar con tu cuenta para hacer esto.'
  if (e.message?.includes('Network request failed') || e.message?.includes('Failed to fetch')) {
    return 'No hay conexión. Revisa tu señal o tu wifi.'
  }
  return 'No pudimos completar la operación. Inténtalo de nuevo.'
}

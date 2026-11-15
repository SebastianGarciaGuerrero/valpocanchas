// Fechas de negocio en hora de Chile. Los instantes llegan de la base como ISO (UTC) y se
// muestran con Intl en America/Santiago; nunca se usa toISOString() para mostrar.

const ZONA = 'America/Santiago'

const fmtFecha = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' })
const fmtHora = new Intl.DateTimeFormat('es-CL', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const fmtDiaLargo = new Intl.DateTimeFormat('es-CL', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })
const fmtDiaCorto = new Intl.DateTimeFormat('es-CL', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })

/** Fecha de un instante en Chile, como 'AAAA-MM-DD'. */
export function fechaChile(instante: Date | string = new Date()): string {
  return fmtFecha.format(typeof instante === 'string' ? new Date(instante) : instante)
}

/** Hora de un instante en Chile, como '19:00'. */
export function horaChile(instante: string): string {
  return fmtHora.format(new Date(instante))
}

// Una fecha 'AAAA-MM-DD' se opera como medianoche UTC: así sumar días no depende de la zona del navegador.
const aUTC = (fecha: string) => {
  const [a, m, d] = fecha.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d))
}
const dosDigitos = (n: number) => String(n).padStart(2, '0')
const deUTC = (d: Date) => `${d.getUTCFullYear()}-${dosDigitos(d.getUTCMonth() + 1)}-${dosDigitos(d.getUTCDate())}`

export function sumarDias(fecha: string, dias: number): string {
  const d = aUTC(fecha)
  d.setUTCDate(d.getUTCDate() + dias)
  return deUTC(d)
}

/** 0 = domingo … 6 = sábado, igual que extract(dow) en la base. */
export function diaSemana(fecha: string): number {
  return aUTC(fecha).getUTCDay()
}

/** Lunes de la semana que contiene la fecha. */
export function lunesDe(fecha: string): string {
  return sumarDias(fecha, -((diaSemana(fecha) + 6) % 7))
}

/** 'jueves, 12 de noviembre' */
export function diaLargo(fecha: string): string {
  return fmtDiaLargo.format(aUTC(fecha))
}

/** 'jue, 12 nov' */
export function diaCorto(fecha: string): string {
  return fmtDiaCorto.format(aUTC(fecha))
}

export const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
/** Orden de lectura: de lunes a domingo. */
export const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0]

/** '09:00:00' → '09:00' */
export const horaCorta = (hora: string) => hora.slice(0, 5)

/** $25.000: pesos chilenos, sin decimales. */
export function formatoPrecio(pesos: number): string {
  return '$' + String(Math.round(pesos)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

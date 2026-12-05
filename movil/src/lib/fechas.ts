// Fechas de negocio en hora de Chile. Los instantes llegan de la base como ISO (UTC).
// Intl se usa solo para convertir a la zona America/Santiago; los nombres de días y meses
// van escritos aquí para no depender del idioma instalado en el teléfono.
// Nunca se usa toISOString() para mostrar fechas.

const partes = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Santiago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function enChile(instante: Date | string) {
  const p: Record<string, string> = {}
  for (const { type, value } of partes.formatToParts(typeof instante === 'string' ? new Date(instante) : instante)) p[type] = value
  return p
}

/** Fecha de un instante en Chile, como 'AAAA-MM-DD'. */
export function fechaChile(instante: Date | string = new Date()): string {
  const p = enChile(instante)
  return `${p.year}-${p.month}-${p.day}`
}

/** Hora de un instante en Chile, como '19:00'. */
export function horaChile(instante: string): string {
  const p = enChile(instante)
  return `${p.hour === '24' ? '00' : p.hour}:${p.minute}`
}

// Una fecha 'AAAA-MM-DD' se opera como medianoche UTC: sumar días no depende de la zona del teléfono.
const aUTC = (fecha: string) => {
  const [a, m, d] = fecha.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d))
}
const dos = (n: number) => String(n).padStart(2, '0')

export function sumarDias(fecha: string, dias: number): string {
  const d = aUTC(fecha)
  d.setUTCDate(d.getUTCDate() + dias)
  return `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** 'jueves 12 de noviembre' */
export function diaLargo(fecha: string): string {
  const d = aUTC(fecha)
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`
}

/** Para elegir día: 'Hoy', 'Mañana' o 'jue 14'. */
export function diaBreve(fecha: string, hoy: string): string {
  if (fecha === hoy) return 'Hoy'
  if (fecha === sumarDias(hoy, 1)) return 'Mañana'
  const d = aUTC(fecha)
  return `${DIAS[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()}`
}

/** Duración entre dos instantes: '1 hora', '1 h 30 min', '2 horas'. */
export function duracion(inicio: string, fin: string): string {
  const minutos = Math.round((new Date(fin).getTime() - new Date(inicio).getTime()) / 60_000)
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (horas === 0) return `${resto} min`
  if (resto === 0) return horas === 1 ? '1 hora' : `${horas} horas`
  return `${horas} h ${resto} min`
}

/** 'jueves 12 de noviembre, 19:00 a 20:00' a partir de los instantes de una reserva. */
export function cuandoEs(inicio: string, fin: string): string {
  return `${diaLargo(fechaChile(inicio))}, ${horaChile(inicio)} a ${horaChile(fin)}`
}

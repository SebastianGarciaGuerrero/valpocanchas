import { useQuery } from '@tanstack/react-query'
import { leerTodo } from './paginas'
import { supabase, supabaseConfigurado } from './supabase'

export type TipoCancha = 'futbol_11' | 'futbol_7' | 'baby_futbol' | 'futsal' | 'multicancha'
export type Superficie = 'pasto_sintetico' | 'pasto_natural' | 'tierra' | 'baldosa' | 'madera' | 'cemento' | 'otra'

export interface Cancha {
  id: number
  nombre: string
  tipo: TipoCancha
  superficie: Superficie | null
  techada: boolean
  iluminacion: boolean
  precio_hora: number | null
  activa: boolean
}

export interface Recinto {
  id: number
  nombre: string
  direccion: string | null
  sector: string | null
  latitud: number
  longitud: number
  estado: 'catastro' | 'activo'
  telefono_contacto: string | null
  email_contacto: string | null
  sitio_web: string | null
  descripcion: string | null
  imagen_url: string | null
  fuente: 'ind' | 'osm' | 'municipal' | 'manual'
  tipo_administracion: string | null
  institucion_administradora: string | null
  estado_conservacion: 'B' | 'R' | 'M' | null
  horas_min_cancelacion: number
  canchas: Cancha[]
}

export const NOMBRE_TIPO: Record<TipoCancha, string> = {
  baby_futbol: 'Baby fútbol',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  futsal: 'Futsal',
  multicancha: 'Multicancha',
}

export const NOMBRE_SUPERFICIE: Record<Superficie, string> = {
  pasto_sintetico: 'Pasto sintético',
  pasto_natural: 'Pasto natural',
  tierra: 'Tierra',
  baldosa: 'Baldosa',
  madera: 'Madera',
  cemento: 'Cemento',
  otra: 'Otra',
}

export const NOMBRE_CONSERVACION = { B: 'Bueno', R: 'Regular', M: 'Malo' } as const

/** $25.000: pesos chilenos, sin decimales. */
export function formatoPrecio(pesos: number): string {
  return '$' + String(Math.round(pesos)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/**
 * Valor de un bloque según el precio por hora: 90 minutos a $25.000 la hora son $37.500.
 * Es el mismo cálculo de los ingresos estimados del panel.
 */
export function valorBloque(precioHora: number, inicio: string, fin: string): number {
  const minutos = (new Date(fin).getTime() - new Date(inicio).getTime()) / 60_000
  return Math.round((precioHora * minutos) / 60)
}

/** Todo el catastro visible, con sus canchas activas. Una sola consulta sirve al mapa, la lista y la ficha. */
export function useRecintos() {
  return useQuery({
    queryKey: ['recintos'],
    enabled: supabaseConfigurado,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const recintos = await leerTodo<Recinto>((desde, hasta) =>
        supabase
          .from('recintos')
          .select(
            'id, nombre, direccion, sector, latitud, longitud, estado, telefono_contacto, email_contacto, sitio_web, descripcion, imagen_url, fuente, tipo_administracion, institucion_administradora, estado_conservacion, horas_min_cancelacion, canchas(id, nombre, tipo, superficie, techada, iluminacion, precio_hora, activa)',
          )
          .not('latitud', 'is', null)
          // Quien administra o reservó en un recinto oculto lo puede leer, pero no va en el mapa.
          .neq('estado', 'oculto')
          .order('nombre')
          .order('id')
          .range(desde, hasta),
      )
      return recintos.map((r) => ({ ...r, canchas: r.canchas.filter((c) => c.activa) }))
    },
  })
}

// ---------------------------------------------------------------- filtros

export interface Filtros {
  /** Nombre, sector o dirección */
  texto: string
  soloFavoritas: boolean
  soloReservables: boolean
  tipos: TipoCancha[]
  superficies: Superficie[]
  techada: boolean
  iluminada: boolean
}

export const SIN_FILTROS: Filtros = { texto: '', soloFavoritas: false, soloReservables: false, tipos: [], superficies: [], techada: false, iluminada: false }

export function hayFiltros(f: Filtros): boolean {
  return f.texto.trim() !== '' || f.soloFavoritas || f.soloReservables || f.techada || f.iluminada || f.tipos.length > 0 || f.superficies.length > 0
}

/** Sin mayúsculas ni tildes: "Barón" aparece al escribir "baron". */
const normalizar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Un recinto pasa si alguna de sus canchas cumple a la vez todos los filtros de cancha. */
export function filtrar(recintos: Recinto[], f: Filtros, favoritas: number[]): Recinto[] {
  const palabras = normalizar(f.texto).split(/\s+/).filter(Boolean)
  const filtraCanchas = f.techada || f.iluminada || f.tipos.length > 0 || f.superficies.length > 0
  return recintos.filter((r) => {
    if (f.soloFavoritas && !favoritas.includes(r.id)) return false
    if (palabras.length > 0) {
      const donde = normalizar([r.nombre, r.sector, r.direccion].filter(Boolean).join(' '))
      if (!palabras.every((p) => donde.includes(p))) return false
    }
    if (f.soloReservables && r.estado !== 'activo') return false
    if (!filtraCanchas) return true
    return r.canchas.some(
      (c) =>
        (f.tipos.length === 0 || f.tipos.includes(c.tipo)) &&
        (f.superficies.length === 0 || (c.superficie !== null && f.superficies.includes(c.superficie))) &&
        (!f.techada || c.techada) &&
        (!f.iluminada || c.iluminacion),
    )
  })
}

/** Resumen de una línea: "2 canchas · Baby fútbol, Fútbol 7". */
export function resumenCanchas(r: Recinto): string {
  const n = r.canchas.length
  if (n === 0) return 'Sin canchas registradas'
  const tipos = [...new Set(r.canchas.map((c) => NOMBRE_TIPO[c.tipo]))].join(', ')
  return `${n} ${n === 1 ? 'cancha' : 'canchas'} · ${tipos}`
}

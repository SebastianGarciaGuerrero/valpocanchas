import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'

export type EstadoRecinto = 'catastro' | 'activo' | 'oculto'
export type TipoCancha = 'futbol_11' | 'futbol_7' | 'baby_futbol' | 'futsal' | 'multicancha'
export type Superficie = 'pasto_sintetico' | 'pasto_natural' | 'tierra' | 'baldosa' | 'madera' | 'cemento' | 'otra'

export interface Cancha {
  id: number
  recinto_id: number
  nombre: string
  tipo: TipoCancha
  superficie: Superficie | null
  techada: boolean
  iluminacion: boolean
  precio_hora: number | null
  duracion_bloque_min: 60 | 90 | 120
  activa: boolean
}

export interface HorarioAtencion {
  recinto_id: number
  dia_semana: number
  abre: string
  cierra: string
}

export interface Recinto {
  id: number
  nombre: string
  direccion: string | null
  sector: string | null
  latitud: number | null
  longitud: number | null
  estado: EstadoRecinto
  admin_id: string | null
  telefono_contacto: string | null
  email_contacto: string | null
  sitio_web: string | null
  descripcion: string | null
  imagen_url: string | null
  fuente: string
  horas_min_cancelacion: number
  canchas: Cancha[]
  horarios_atencion: HorarioAtencion[]
  dueno: { nombre_completo: string; telefono: string | null } | null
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

export const ETIQUETA_ESTADO: Record<EstadoRecinto, string> = {
  catastro: 'En catastro',
  activo: 'Recibe reservas',
  oculto: 'Oculto',
}

const CAMPOS_RECINTO =
  'id, nombre, direccion, sector, latitud, longitud, estado, admin_id, telefono_contacto, email_contacto, sitio_web, descripcion, imagen_url, fuente, horas_min_cancelacion, canchas(*), horarios_atencion(*), dueno:perfiles!admin_id(nombre_completo, telefono)'

export function useRecinto(id: number) {
  return useQuery({
    queryKey: ['recinto', id],
    enabled: Number.isFinite(id),
    queryFn: async () => {
      const { data, error } = await supabase.from('recintos').select(CAMPOS_RECINTO).eq('id', id).maybeSingle()
      if (error) throw error
      if (!data) return null
      const recinto = data as unknown as Recinto
      recinto.canchas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
      return recinto
    },
  })
}

export type DatosRecinto = Pick<
  Recinto,
  'nombre' | 'direccion' | 'sector' | 'latitud' | 'longitud' | 'telefono_contacto' | 'email_contacto' | 'sitio_web' | 'descripcion' | 'horas_min_cancelacion'
>

/** Refresca la ficha del recinto y los listados después de un cambio. */
function useRefrescar(id?: number) {
  const queryClient = useQueryClient()
  return () => {
    if (id !== undefined) queryClient.invalidateQueries({ queryKey: ['recinto', id] })
    queryClient.invalidateQueries({ queryKey: ['recintos'] })
  }
}

export function useGuardarRecinto(id: number) {
  const refrescar = useRefrescar(id)
  return useMutation({
    mutationFn: async (datos: DatosRecinto) => {
      const { error } = await supabase.from('recintos').update(datos).eq('id', id)
      if (error) throw error
    },
    onSuccess: refrescar,
  })
}

export function useCrearRecinto() {
  const refrescar = useRefrescar()
  return useMutation({
    mutationFn: async (datos: Pick<Recinto, 'nombre' | 'direccion' | 'sector' | 'latitud' | 'longitud'>) => {
      const { data, error } = await supabase
        .from('recintos')
        .insert({ ...datos, fuente: 'manual', estado: 'catastro' })
        .select('id')
        .single()
      if (error) throw error
      return data.id as number
    },
    onSuccess: refrescar,
  })
}

export type DatosCancha = Omit<Cancha, 'id' | 'recinto_id'>

export function useGuardarCancha(recintoId: number) {
  const refrescar = useRefrescar(recintoId)
  return useMutation({
    mutationFn: async ({ id, datos }: { id?: number; datos: DatosCancha }) => {
      const consulta = id
        ? supabase.from('canchas').update(datos).eq('id', id)
        : supabase.from('canchas').insert({ ...datos, recinto_id: recintoId })
      const { error } = await consulta
      if (error) throw error
    },
    onSuccess: refrescar,
  })
}

/** Guarda la semana completa: los días abiertos se insertan o actualizan y los cerrados se borran. */
export function useGuardarHorario(recintoId: number) {
  const refrescar = useRefrescar(recintoId)
  return useMutation({
    mutationFn: async (dias: { dia_semana: number; abre: string; cierra: string }[]) => {
      const abiertos = dias.map((d) => d.dia_semana)
      const cerrados = [0, 1, 2, 3, 4, 5, 6].filter((d) => !abiertos.includes(d))
      if (cerrados.length > 0) {
        const { error } = await supabase.from('horarios_atencion').delete().eq('recinto_id', recintoId).in('dia_semana', cerrados)
        if (error) throw error
      }
      if (dias.length > 0) {
        const { error } = await supabase
          .from('horarios_atencion')
          .upsert(dias.map((d) => ({ ...d, recinto_id: recintoId })), { onConflict: 'recinto_id,dia_semana' })
        if (error) throw error
      }
    },
    onSuccess: refrescar,
  })
}

export function useActivarPorCorreo(recintoId: number) {
  const refrescar = useRefrescar(recintoId)
  return useMutation({
    mutationFn: async (correo: string) => {
      const { error } = await supabase.rpc('activar_recinto_por_correo', { p_recinto: recintoId, p_correo: correo })
      if (error) throw error
    },
    onSuccess: refrescar,
  })
}

export function useCambiarEstado(recintoId: number) {
  const refrescar = useRefrescar(recintoId)
  return useMutation({
    mutationFn: async (estado: EstadoRecinto) => {
      const { error } = await supabase.rpc('cambiar_estado_recinto', { p_recinto: recintoId, p_estado: estado })
      if (error) throw error
    },
    onSuccess: refrescar,
  })
}

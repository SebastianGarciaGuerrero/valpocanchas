import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { fechaChile, sumarDias } from './fechas'
import { leerTodo } from './paginas'
import { supabase } from './supabase'

export type EstadoReserva = 'pendiente' | 'confirmada' | 'rechazada' | 'cancelada'
export type TipoReserva = 'normal' | 'fija' | 'bloqueo'

export interface Reserva {
  id: number
  cancha_id: number
  tipo: TipoReserva
  estado: EstadoReserva
  inicio: string
  fin: string
  nota: string | null
  horario_fijo_id: number | null
  jugador: { nombre_completo: string; telefono: string | null } | null
  cancha?: { id: number; nombre: string; recinto_id: number }
}

export interface Bloque {
  inicio: string
  fin: string
  libre: boolean
}

export interface HoraFija {
  id: number
  cancha_id: number
  titular: string
  dia_semana: number
  hora_inicio: string
  vigente_desde: string
  vigente_hasta: string
  activo: boolean
}

const CAMPOS_RESERVA = 'id, cancha_id, tipo, estado, inicio, fin, nota, horario_fijo_id, jugador:perfiles!jugador_id(nombre_completo, telefono)'

/** A quién corresponde una reserva, para mostrar en el calendario. */
export function titular(r: Reserva): string {
  if (r.tipo === 'bloqueo') return r.nota || 'Sin motivo'
  if (r.tipo === 'fija') return r.nota || r.jugador?.nombre_completo || 'Hora fija'
  return r.jugador?.nombre_completo || 'Jugador'
}

/**
 * Una semana de una cancha: los bloques de cada día (los mismos que ve la app, calculados por
 * la base con disponibilidad()) y las reservas vivas que caen en esos días.
 */
export function useSemana(canchaId: number | undefined, lunes: string) {
  return useQuery({
    queryKey: ['calendario', 'semana', canchaId, lunes],
    enabled: canchaId !== undefined,
    refetchInterval: 60_000,
    queryFn: async () => {
      const fechas = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))
      const [bloques, reservas] = await Promise.all([
        Promise.all(
          fechas.map(async (fecha) => {
            const { data, error } = await supabase.rpc('disponibilidad', { p_cancha: canchaId, p_fecha: fecha })
            if (error) throw error
            return data as Bloque[]
          }),
        ),
        // Margen de un día a cada lado: después se agrupa por la fecha en hora de Chile.
        supabase
          .from('reservas')
          .select(CAMPOS_RESERVA)
          .eq('cancha_id', canchaId!)
          .in('estado', ['pendiente', 'confirmada'])
          .gte('inicio', `${sumarDias(lunes, -1)}T00:00:00Z`)
          .lt('inicio', `${sumarDias(lunes, 8)}T00:00:00Z`),
      ])
      if (reservas.error) throw reservas.error
      const lista = reservas.data as unknown as Reserva[]
      return fechas.map((fecha, i) => ({
        fecha,
        bloques: bloques[i],
        reservas: lista.filter((r) => fechaChile(r.inicio) === fecha),
      }))
    },
  })
}

/** Solicitudes por responder de todas las canchas del recinto. */
export function usePendientes(recintoId: number) {
  return useQuery({
    queryKey: ['calendario', 'pendientes', recintoId],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reservas')
        .select(`${CAMPOS_RESERVA}, cancha:canchas!inner(id, nombre, recinto_id)`)
        .eq('cancha.recinto_id', recintoId)
        .eq('estado', 'pendiente')
        .gt('inicio', new Date().toISOString())
        .order('inicio')
      if (error) throw error
      return data as unknown as Reserva[]
    },
  })
}

export interface PendientesRecinto {
  recintoId: number
  total: number
  /** La solicitud más próxima, para mostrar en el aviso. */
  proxima: Reserva
}

/**
 * Solicitudes por responder de todos los recintos que esta cuenta puede ver (RLS: el dueño ve
 * las de sus recintos; la administración general, todas). Agrupadas por recinto.
 * La clave empieza con 'calendario', así useCalendarioEnVivo la refresca en tiempo real.
 */
export function usePendientesPorRecinto() {
  return useQuery({
    queryKey: ['calendario', 'pendientes-por-recinto'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const ahora = new Date().toISOString()
      const pendientes = await leerTodo<Reserva>((desde, hasta) =>
        supabase
          .from('reservas')
          .select(`${CAMPOS_RESERVA}, cancha:canchas!inner(id, nombre, recinto_id)`)
          .eq('estado', 'pendiente')
          .gt('inicio', ahora)
          .order('inicio')
          .order('id')
          .range(desde, hasta),
      )
      const porRecinto = new Map<number, PendientesRecinto>()
      for (const r of pendientes) {
        const id = r.cancha!.recinto_id
        const actual = porRecinto.get(id)
        if (actual) actual.total += 1
        else porRecinto.set(id, { recintoId: id, total: 1, proxima: r })
      }
      return porRecinto
    },
  })
}

export function useHorasFijas(canchaId: number | undefined) {
  return useQuery({
    queryKey: ['calendario', 'fijas', canchaId],
    enabled: canchaId !== undefined,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('horarios_fijos')
        .select('id, cancha_id, titular, dia_semana, hora_inicio, vigente_desde, vigente_hasta, activo')
        .eq('cancha_id', canchaId!)
        .eq('activo', true)
        .order('dia_semana')
        .order('hora_inicio')
      if (error) throw error
      return data as HoraFija[]
    },
  })
}

function useAccion<T>(accion: (datos: T) => PromiseLike<{ error: unknown }>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (datos: T) => {
      const { error } = await accion(datos)
      if (error) throw error
    },
    // Con éxito o con error se refresca: si falló porque alguien se adelantó, el calendario lo muestra.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['calendario'] }),
  })
}

export const useResponder = () =>
  useAccion((d: { id: number; estado: 'confirmada' | 'rechazada' | 'cancelada'; nota?: string }) =>
    supabase.rpc('responder_reserva', { p_reserva: d.id, p_estado: d.estado, p_nota: d.nota ?? null }),
  )

export const useBloquear = () =>
  useAccion((d: { canchaId: number; inicio: string; fin: string; nota: string }) =>
    supabase.rpc('bloquear_horario', { p_cancha: d.canchaId, p_inicio: d.inicio, p_fin: d.fin, p_nota: d.nota || null }),
  )

export const useCrearHoraFija = () =>
  useAccion((d: { canchaId: number; titular: string; diaSemana: number; hora: string; desde: string; hasta: string }) =>
    supabase.rpc('crear_horario_fijo', {
      p_cancha: d.canchaId,
      p_titular: d.titular,
      p_dia_semana: d.diaSemana,
      p_hora_inicio: d.hora,
      p_desde: d.desde,
      p_hasta: d.hasta,
    }),
  )

export const useTerminarHoraFija = () => useAccion((id: number) => supabase.rpc('terminar_horario_fijo', { p_fijo: id }))

/**
 * Tiempo real: cuando cambia una reserva que este usuario puede ver, el calendario se refresca.
 * Realtime respeta RLS, así que a cada dueño le llegan solo los cambios de sus recintos.
 */
export function useCalendarioEnVivo() {
  const queryClient = useQueryClient()
  useEffect(() => {
    const canal = supabase
      .channel('calendario-reservas')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reservas' }, () => {
        queryClient.invalidateQueries({ queryKey: ['calendario'] })
      })
      .subscribe()
    return () => {
      supabase.removeChannel(canal)
    }
  }, [queryClient])
}

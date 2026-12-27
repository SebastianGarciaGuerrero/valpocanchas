import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { supabase } from './supabase'

export interface Bloque {
  inicio: string
  fin: string
  libre: boolean
}

export type EstadoReserva = 'pendiente' | 'confirmada' | 'rechazada' | 'cancelada'

export interface MiReserva {
  id: number
  inicio: string
  fin: string
  estado: EstadoReserva
  tipo: 'normal' | 'fija' | 'bloqueo'
  cancha: {
    id: number
    nombre: string
    precio_hora: number | null
    recinto: {
      id: number
      nombre: string
      direccion: string | null
      telefono_contacto: string | null
      horas_min_cancelacion: number
      latitud: number | null
      longitud: number | null
    } | null // null si el recinto se ocultó y la base no deja leerlo
  }
}

export const NOMBRE_ESTADO: Record<EstadoReserva, string> = {
  pendiente: 'Esperando confirmación del recinto',
  confirmada: 'Confirmada',
  rechazada: 'Rechazada por el recinto',
  cancelada: 'Cancelada',
}

/** Bloques de un día para una cancha. Los calcula la base; aquí nunca se decide qué está libre. */
export function useDisponibilidad(canchaId: number | undefined, fecha: string) {
  return useQuery({
    queryKey: ['disponibilidad', canchaId, fecha],
    enabled: canchaId !== undefined,
    staleTime: 15_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('disponibilidad', { p_cancha: canchaId, p_fecha: fecha })
      if (error) throw error
      return data as Bloque[]
    },
  })
}

/** Tiempo real: si alguien toma o libera una hora de esta cancha, la disponibilidad se vuelve a pedir. */
export function useOcupacionEnVivo(canchaId: number | undefined) {
  const queryClient = useQueryClient()
  useEffect(() => {
    if (canchaId === undefined) return
    const canal = supabase
      .channel(`ocupacion-${canchaId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ocupacion', filter: `cancha_id=eq.${canchaId}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['disponibilidad', canchaId] })
      })
      .subscribe()
    return () => {
      supabase.removeChannel(canal)
    }
  }, [canchaId, queryClient])
}

export function useSolicitarReserva() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ canchaId, inicio }: { canchaId: number; inicio: string }) => {
      const { error } = await supabase.rpc('solicitar_reserva', { p_cancha: canchaId, p_inicio: inicio })
      if (error) throw error
    },
    // También si falla: lo más común es que otra persona haya tomado la hora.
    onSettled: (_d, _e, { canchaId }) => {
      queryClient.invalidateQueries({ queryKey: ['disponibilidad', canchaId] })
      queryClient.invalidateQueries({ queryKey: ['mis-reservas'] })
    },
  })
}

export function useMisReservas(idUsuario: string | undefined) {
  return useQuery({
    queryKey: ['mis-reservas', idUsuario],
    enabled: Boolean(idUsuario),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reservas')
        .select(
          'id, inicio, fin, estado, tipo, cancha:canchas(id, nombre, precio_hora, recinto:recintos(id, nombre, direccion, telefono_contacto, horas_min_cancelacion, latitud, longitud))',
        )
        .eq('jugador_id', idUsuario!)
        .order('inicio', { ascending: false })
        .limit(60)
      if (error) throw error
      return data as unknown as MiReserva[]
    },
  })
}

/** Tiempo real: cuando el recinto confirma o rechaza, "Mis reservas" se actualiza sola. */
export function useMisReservasEnVivo(idUsuario: string | undefined) {
  const queryClient = useQueryClient()
  useEffect(() => {
    if (!idUsuario) return
    const canal = supabase
      .channel(`mis-reservas-${idUsuario}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reservas', filter: `jugador_id=eq.${idUsuario}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['mis-reservas'] })
      })
      .subscribe()
    return () => {
      supabase.removeChannel(canal)
    }
  }, [idUsuario, queryClient])
}

export function useCancelarReserva() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.rpc('cancelar_reserva', { p_reserva: id })
      if (error) throw error
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['mis-reservas'] })
      queryClient.invalidateQueries({ queryKey: ['disponibilidad'] })
    },
  })
}

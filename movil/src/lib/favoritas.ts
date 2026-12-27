import { useSyncExternalStore } from 'react'

// Recintos favoritos. Viven solo en este teléfono (el localStorage de expo-sqlite, ver supabase.ts):
// no exigen cuenta y no se manda a la base qué le gusta a cada persona.
const CLAVE = 'favoritas'

function leer(): number[] {
  try {
    const guardado: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]')
    return Array.isArray(guardado) ? guardado.filter((x) => typeof x === 'number') : []
  } catch {
    return []
  }
}

let actuales: number[] | null = null
const oyentes = new Set<() => void>()

const obtener = () => (actuales ??= leer())

function suscribir(oyente: () => void) {
  oyentes.add(oyente)
  return () => {
    oyentes.delete(oyente)
  }
}

export function alternarFavorita(id: number) {
  const antes = obtener()
  actuales = antes.includes(id) ? antes.filter((x) => x !== id) : [...antes, id]
  localStorage.setItem(CLAVE, JSON.stringify(actuales))
  oyentes.forEach((avisar) => avisar())
}

export function useFavoritas(): number[] {
  return useSyncExternalStore(suscribir, obtener, obtener)
}

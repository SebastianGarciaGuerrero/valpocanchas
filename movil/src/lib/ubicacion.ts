import * as Location from 'expo-location'
import { useState } from 'react'

export interface Posicion {
  latitud: number
  longitud: number
}

/** Ubicación de la persona. Solo se pide cuando toca un botón: el mapa abre sin esperar el GPS (RNF-01). */
export function useUbicacion() {
  const [posicion, setPosicion] = useState<Posicion | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [buscando, setBuscando] = useState(false)

  async function pedir(): Promise<Posicion | null> {
    setAviso(null)
    setBuscando(true)
    try {
      const permiso = await Location.requestForegroundPermissionsAsync()
      if (!permiso.granted) {
        setAviso('Para ver qué canchas te quedan cerca, permite el acceso a tu ubicación en los ajustes del teléfono.')
        return null
      }
      const { coords } =
        (await Location.getLastKnownPositionAsync()) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }))
      const nueva = { latitud: coords.latitude, longitud: coords.longitude }
      setPosicion(nueva)
      return nueva
    } catch {
      setAviso('No pudimos obtener tu ubicación. Revisa que el GPS esté encendido.')
      return null
    } finally {
      setBuscando(false)
    }
  }

  return { posicion, aviso, buscando, pedir, cerrarAviso: () => setAviso(null) }
}

export type Ubicacion = ReturnType<typeof useUbicacion>

/** Metros en línea recta entre dos puntos (haversine). */
export function metrosEntre(a: Posicion, b: Posicion): number {
  const rad = (grados: number) => (grados * Math.PI) / 180
  const h =
    Math.sin(rad(b.latitud - a.latitud) / 2) ** 2 +
    Math.cos(rad(a.latitud)) * Math.cos(rad(b.latitud)) * Math.sin(rad(b.longitud - a.longitud) / 2) ** 2
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h))
}

/** 'a 350 m' o 'a 1,2 km'. En los cerros el camino es más largo: es una distancia en línea recta. */
export function formatoDistancia(metros: number): string {
  const redondeados = Math.round(metros / 50) * 50
  if (redondeados < 1000) return `a ${Math.max(50, redondeados)} m`
  return `a ${(metros / 1000).toFixed(1).replace('.', ',')} km`
}

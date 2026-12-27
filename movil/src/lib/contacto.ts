import { Linking, Share } from 'react-native'
import { cuandoEs } from './fechas'
import type { MiReserva } from './reservas'

export const abrir = (url: string) => Linking.openURL(url).catch(() => {})

interface Punto {
  latitud: number
  longitud: number
}

export const urlComoLlegar = ({ latitud, longitud }: Punto) =>
  `https://www.google.com/maps/dir/?api=1&destination=${latitud},${longitud}`

/** Abre el menú de compartir del teléfono con los datos del partido, para mandarlo al grupo. */
export function compartirPartido({ inicio, fin, cancha }: MiReserva) {
  const { recinto } = cancha
  if (!recinto) return
  const { nombre, direccion, latitud, longitud } = recinto
  const message = [
    `⚽ Partido en ${nombre} (${cancha.nombre})`,
    cuandoEs(inicio, fin),
    direccion,
    latitud !== null && longitud !== null && `Cómo llegar: ${urlComoLlegar({ latitud, longitud })}`,
  ]
    .filter(Boolean)
    .join('\n')
  Share.share({ message }).catch(() => {})
}

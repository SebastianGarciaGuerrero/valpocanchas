import { useEffect, useState } from 'react'
import { AccessibilityInfo, Easing } from 'react-native'

// Escala de movimiento de transitions.dev (https://transitions.dev), en milisegundos. Es la misma del
// panel web (admin/src/index.css). Abrir demora más que cerrar.
export const DURACION = { escalon: 40, presionar: 80, soltar: 150, rapida: 250, hoja: 400, enfasis: 500 }

/** Curva de lo que entra, sale o cambia de lugar: parte rápido y frena suave. */
export const SUAVE = Easing.bezier(0.22, 1, 0.36, 1)
/** Curva con un rebote corto. Solo para celebrar algo que resultó. */
export const REBOTE = Easing.bezier(0.34, 1.36, 0.64, 1)

/** true si la persona pidió menos animaciones en los ajustes del teléfono. */
export function useMenosMovimiento(): boolean {
  const [menos, setMenos] = useState(false)
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setMenos)
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setMenos)
    return () => sub.remove()
  }, [])
  return menos
}

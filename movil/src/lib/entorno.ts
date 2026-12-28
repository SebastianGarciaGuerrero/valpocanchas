import * as Updates from 'expo-updates'
import { fechaChile, horaChile } from './fechas'

const esPruebas = process.env.EXPO_PUBLIC_ENTORNO === 'pruebas'

/** 'Pruebas 27/12 21:03': cuándo se publicó la versión que está corriendo. En vivo desde el PC no hay fecha. */
function tituloPruebas() {
  const publicada = Updates.createdAt
  if (!publicada) return 'Pruebas en vivo'
  const [, mes, dia] = fechaChile(publicada).split('-')
  return `Pruebas ${dia}/${mes} ${horaChile(publicada.toISOString())}`
}

/** Título del inicio. En pruebas avisa que los datos no son los reales y qué versión se está viendo. */
export const TITULO = esPruebas ? tituloPruebas() : 'ValpoCanchas'

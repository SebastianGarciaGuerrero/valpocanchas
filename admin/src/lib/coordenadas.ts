/**
 * Lee "latitud, longitud" como las copia Google Maps (-33.0472, -71.6127).
 * Devuelve las coordenadas, null en ambas si el texto está vacío, o un mensaje de error.
 */
export function leerCoordenadas(texto: string): { latitud: number | null; longitud: number | null } | string {
  if (!texto.trim()) return { latitud: null, longitud: null }
  const partes = texto.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$/)
  if (!partes) return 'Escribe las coordenadas como "latitud, longitud", por ejemplo: -33.0472, -71.6127'
  const latitud = Number(partes[1])
  const longitud = Number(partes[2])
  // La Región de Valparaíso continental queda aproximadamente en este rectángulo.
  if (latitud < -34 || latitud > -32 || longitud < -72.5 || longitud > -70.5) {
    return 'Esas coordenadas quedan fuera de la Región de Valparaíso. Revisa que la latitud vaya primero (cerca de -33) y la longitud después (cerca de -71,6).'
  }
  return { latitud, longitud }
}

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'

const BUCKET = 'recintos'
const LADO_MAXIMO = 1600

/**
 * Reduce la foto antes de subirla (lado mayor de 1600 px, JPEG): una foto de celular de 5 MB
 * queda en unos 300 KB, para que la ficha cargue rápido con 4G.
 */
export async function reducirImagen(archivo: File): Promise<Blob> {
  let imagen: ImageBitmap
  try {
    imagen = await createImageBitmap(archivo)
  } catch {
    throw new Error('Ese archivo no es una imagen que podamos leer. Usa una foto JPG o PNG.')
  }
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(imagen.width * escala)
  lienzo.height = Math.round(imagen.height * escala)
  lienzo.getContext('2d')!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
  return new Promise((resolve, reject) =>
    lienzo.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No pudimos procesar la imagen.'))), 'image/jpeg', 0.82),
  )
}

/** Ruta dentro del bucket a partir de la URL pública, o null si la URL no es de nuestro bucket. */
function rutaDe(url: string | null): string | null {
  const marca = `/object/public/${BUCKET}/`
  const i = url?.indexOf(marca) ?? -1
  return i >= 0 ? decodeURIComponent(url!.slice(i + marca.length)) : null
}

/** Sube la foto nueva (o la quita si archivo es null), guarda su URL en el recinto y borra la anterior. */
export function useCambiarFoto(recintoId: number, urlActual: string | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (archivo: File | null) => {
      let url: string | null = null
      if (archivo) {
        const foto = await reducirImagen(archivo)
        // Nombre único por subida: la URL cambia y ningún teléfono se queda con la foto vieja en caché.
        const ruta = `${recintoId}/${Date.now()}.jpg`
        const subida = await supabase.storage.from(BUCKET).upload(ruta, foto, { contentType: 'image/jpeg', cacheControl: '31536000' })
        if (subida.error) throw subida.error
        url = supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl
      }
      const { error } = await supabase.from('recintos').update({ imagen_url: url }).eq('id', recintoId)
      if (error) throw error
      const anterior = rutaDe(urlActual)
      if (anterior) await supabase.storage.from(BUCKET).remove([anterior]) // si falla, solo queda un archivo sin usar
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recinto', recintoId] }),
  })
}

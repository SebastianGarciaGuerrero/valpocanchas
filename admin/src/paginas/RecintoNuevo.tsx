import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Aviso, Boton, Campo, Seccion } from '../componentes/ui'
import { leerCoordenadas } from '../lib/coordenadas'
import { mensajeBase } from '../lib/errores'
import { useCrearRecinto } from '../lib/recintos'

/** Alta de un recinto en el catastro (solo administración general; la base lo exige por RLS). */
export default function RecintoNuevo() {
  const navegar = useNavigate()
  const crear = useCrearRecinto()
  const [error, setError] = useState<string | null>(null)

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const texto = (campo: string) => String(datos.get(campo) ?? '').trim()
    if (!texto('nombre')) return setError('El recinto necesita un nombre.')
    const coordenadas = leerCoordenadas(texto('coordenadas'))
    if (typeof coordenadas === 'string') return setError(coordenadas)
    if (coordenadas.latitud === null) return setError('Indica las coordenadas para que el recinto aparezca en el mapa.')
    setError(null)
    crear.mutate(
      { nombre: texto('nombre'), direccion: texto('direccion') || null, sector: texto('sector') || null, ...coordenadas },
      { onSuccess: (id) => navegar(`/recintos/${id}`, { replace: true }), onError: (err) => setError(mensajeBase(err)) },
    )
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link to="/" className="text-sm text-teal-700 hover:underline dark:text-teal-400">
          ← Volver
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Nuevo recinto</h1>
      </div>
      <Seccion titulo="Datos básicos" descripcion="Queda en el catastro. Después podrás agregar sus canchas, su horario y activarlo.">
        <form onSubmit={enviar} className="space-y-4" noValidate>
          <Campo etiqueta="Nombre" name="nombre" required autoFocus />
          <Campo etiqueta="Dirección" name="direccion" />
          <Campo etiqueta="Sector o cerro" name="sector" placeholder="Cerro Bellavista" />
          <Campo
            etiqueta="Coordenadas (latitud, longitud)"
            name="coordenadas"
            placeholder="-33.0472, -71.6127"
            ayuda="En Google Maps: clic derecho sobre el lugar y toca las coordenadas para copiarlas."
          />
          {error && <Aviso tono="error">{error}</Aviso>}
          <Boton type="submit" cargando={crear.isPending}>
            Crear recinto
          </Boton>
        </form>
      </Seccion>
    </div>
  )
}

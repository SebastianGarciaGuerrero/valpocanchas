import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { Area, Aviso, Boton, Campo, Cargando, Seccion, Selector } from '../componentes/ui'
import { leerCoordenadas } from '../lib/coordenadas'
import { mensajeBase } from '../lib/errores'
import { DIAS_SEMANA, formatoPrecio, horaCorta, ORDEN_DIAS } from '../lib/fechas'
import { useCambiarFoto } from '../lib/fotos'
import {
  ETIQUETA_ESTADO,
  NOMBRE_SUPERFICIE,
  NOMBRE_TIPO,
  useActivarPorCorreo,
  useCambiarEstado,
  useGuardarCancha,
  useGuardarHorario,
  useGuardarRecinto,
  useRecinto,
  type Cancha,
  type DatosCancha,
  type Recinto,
  type Superficie,
  type TipoCancha,
} from '../lib/recintos'
import { useSesion } from '../lib/sesion'

const texto = (datos: FormData, campo: string) => String(datos.get(campo) ?? '').trim()
const opcional = (datos: FormData, campo: string) => texto(datos, campo) || null

// ---------------------------------------------------------------- datos generales

function FormDatos({ recinto }: { recinto: Recinto }) {
  const guardar = useGuardarRecinto(recinto.id)
  const [error, setError] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    setGuardado(false)
    const nombre = texto(datos, 'nombre')
    if (!nombre) return setError('El recinto necesita un nombre.')
    const coordenadas = leerCoordenadas(texto(datos, 'coordenadas'))
    if (typeof coordenadas === 'string') return setError(coordenadas)
    const horas = Number(texto(datos, 'horas_min_cancelacion'))
    if (!Number.isInteger(horas) || horas < 0) return setError('Las horas de anticipación deben ser un número entero, 0 o más.')
    setError(null)
    guardar.mutate(
      {
        nombre,
        direccion: opcional(datos, 'direccion'),
        sector: opcional(datos, 'sector'),
        ...coordenadas,
        telefono_contacto: opcional(datos, 'telefono_contacto'),
        email_contacto: opcional(datos, 'email_contacto'),
        sitio_web: opcional(datos, 'sitio_web'),
        descripcion: opcional(datos, 'descripcion'),
        horas_min_cancelacion: horas,
      },
      { onSuccess: () => setGuardado(true), onError: (err) => setError(mensajeBase(err)) },
    )
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <div className="grid gap-4 md:grid-cols-2">
        <Campo etiqueta="Nombre" name="nombre" defaultValue={recinto.nombre} required />
        <Campo etiqueta="Sector o cerro" name="sector" defaultValue={recinto.sector ?? ''} placeholder="Playa Ancha" />
        <Campo etiqueta="Dirección" name="direccion" defaultValue={recinto.direccion ?? ''} />
        <Campo
          etiqueta="Coordenadas (latitud, longitud)"
          name="coordenadas"
          defaultValue={recinto.latitud !== null ? `${recinto.latitud}, ${recinto.longitud}` : ''}
          placeholder="-33.0472, -71.6127"
          ayuda="En Google Maps: clic derecho sobre el lugar y toca las coordenadas para copiarlas."
        />
        <Campo
          etiqueta="Teléfono de contacto"
          name="telefono_contacto"
          type="tel"
          defaultValue={recinto.telefono_contacto ?? ''}
          placeholder="+56 9 1234 5678"
          ayuda="Se muestra en la app con botones para llamar y escribir por WhatsApp."
        />
        <Campo etiqueta="Correo de contacto" name="email_contacto" type="email" defaultValue={recinto.email_contacto ?? ''} />
        <Campo etiqueta="Sitio web o Instagram" name="sitio_web" defaultValue={recinto.sitio_web ?? ''} />
        <Campo
          etiqueta="Anticipación mínima para cancelar (horas)"
          name="horas_min_cancelacion"
          type="number"
          min={0}
          defaultValue={recinto.horas_min_cancelacion}
          ayuda="Un jugador puede cancelar su reserva hasta estas horas antes del partido."
        />
      </div>
      <Area etiqueta="Descripción" name="descripcion" defaultValue={recinto.descripcion ?? ''} />
      {error && <Aviso tono="error">{error}</Aviso>}
      {guardado && !error && <Aviso tono="exito">Datos guardados.</Aviso>}
      <Boton type="submit" cargando={guardar.isPending}>
        Guardar datos
      </Boton>
    </form>
  )
}

// ---------------------------------------------------------------- foto

function SeccionFoto({ recinto }: { recinto: Recinto }) {
  const cambiar = useCambiarFoto(recinto.id, recinto.imagen_url)
  const [error, setError] = useState<string | null>(null)
  // Los errores de la base se traducen; los de leer la imagen ya vienen escritos para la persona.
  const alFallar = (err: unknown) => setError(err instanceof Error && !('code' in err) && !('statusCode' in err) ? err.message : mensajeBase(err))

  return (
    <div className="flex flex-wrap items-start gap-5">
      {recinto.imagen_url ? (
        <img src={recinto.imagen_url} alt={`Foto de ${recinto.nombre}`} className="aspect-video w-72 rounded-xl border border-slate-200 object-cover dark:border-slate-800" />
      ) : (
        <div className="flex aspect-video w-72 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500 dark:border-slate-700">
          Sin foto
        </div>
      )}
      <div className="min-w-56 flex-1 space-y-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{recinto.imagen_url ? 'Cambiar foto' : 'Subir foto'}</span>
          <input
            type="file"
            name="foto"
            accept="image/jpeg,image/png,image/webp"
            disabled={cambiar.isPending}
            onChange={(e) => {
              const archivo = e.target.files?.[0]
              e.target.value = ''
              if (!archivo) return
              setError(null)
              cambiar.mutate(archivo, { onError: alFallar })
            }}
            className="block w-full text-sm file:mr-3 file:h-10 file:rounded-lg file:border-0 file:bg-teal-700 file:px-4 file:font-medium file:text-white hover:file:bg-teal-800"
          />
          <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
            JPG, PNG o WebP. Se reduce sola antes de subir, para que cargue rápido en el celular.
          </span>
        </label>
        {cambiar.isPending && <p className="text-sm text-slate-500">Guardando la foto…</p>}
        {error && <Aviso tono="error">{error}</Aviso>}
        {recinto.imagen_url && (
          <Boton variante="secundario" disabled={cambiar.isPending} onClick={() => cambiar.mutate(null, { onError: alFallar })}>
            Quitar foto
          </Boton>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- canchas

function FormCancha({ recintoId, cancha, onListo }: { recintoId: number; cancha?: Cancha; onListo: () => void }) {
  const guardar = useGuardarCancha(recintoId)
  const [error, setError] = useState<string | null>(null)

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const nombre = texto(datos, 'nombre')
    if (!nombre) return setError('La cancha necesita un nombre, por ejemplo "Cancha 1".')
    const precioTexto = texto(datos, 'precio_hora')
    const precio = precioTexto === '' ? null : Number(precioTexto)
    if (precio !== null && (!Number.isInteger(precio) || precio < 0)) return setError('El precio debe ser un número entero de pesos.')
    setError(null)
    const cambios: DatosCancha = {
      nombre,
      tipo: texto(datos, 'tipo') as TipoCancha,
      superficie: (texto(datos, 'superficie') || null) as Superficie | null,
      precio_hora: precio,
      duracion_bloque_min: Number(texto(datos, 'duracion_bloque_min')) as 60 | 90 | 120,
      techada: datos.get('techada') === 'on',
      iluminacion: datos.get('iluminacion') === 'on',
      activa: cancha ? datos.get('activa') === 'on' : true,
    }
    guardar.mutate({ id: cancha?.id, datos: cambios }, { onSuccess: onListo, onError: (err) => setError(mensajeBase(err)) })
  }

  return (
    <form onSubmit={enviar} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950" noValidate>
      <div className="grid gap-4 md:grid-cols-3">
        <Campo etiqueta="Nombre" name="nombre" defaultValue={cancha?.nombre ?? ''} placeholder="Cancha 1" autoFocus />
        <Selector etiqueta="Tipo" name="tipo" defaultValue={cancha?.tipo ?? 'baby_futbol'}>
          {Object.entries(NOMBRE_TIPO).map(([valor, nombre]) => (
            <option key={valor} value={valor}>
              {nombre}
            </option>
          ))}
        </Selector>
        <Selector etiqueta="Superficie" name="superficie" defaultValue={cancha?.superficie ?? ''}>
          <option value="">Sin información</option>
          {Object.entries(NOMBRE_SUPERFICIE).map(([valor, nombre]) => (
            <option key={valor} value={valor}>
              {nombre}
            </option>
          ))}
        </Selector>
        <Campo
          etiqueta="Precio por hora (pesos)"
          name="precio_hora"
          type="number"
          min={0}
          step={500}
          defaultValue={cancha?.precio_hora ?? ''}
          placeholder="25000"
        />
        <Selector etiqueta="Duración de cada bloque" name="duracion_bloque_min" defaultValue={cancha?.duracion_bloque_min ?? 60}>
          <option value={60}>1 hora</option>
          <option value={90}>1 hora y media</option>
          <option value={120}>2 horas</option>
        </Selector>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" name="techada" defaultChecked={cancha?.techada} className="h-4 w-4 accent-teal-700" /> Techada
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" name="iluminacion" defaultChecked={cancha?.iluminacion} className="h-4 w-4 accent-teal-700" /> Con iluminación
        </label>
        {cancha && (
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" name="activa" defaultChecked={cancha.activa} className="h-4 w-4 accent-teal-700" /> Disponible (desmarca para
            desactivarla)
          </label>
        )}
      </div>
      {error && <Aviso tono="error">{error}</Aviso>}
      <div className="flex gap-3">
        <Boton type="submit" cargando={guardar.isPending}>
          {cancha ? 'Guardar cancha' : 'Agregar cancha'}
        </Boton>
        <Boton type="button" variante="secundario" onClick={onListo}>
          Cancelar
        </Boton>
      </div>
    </form>
  )
}

function SeccionCanchas({ recinto }: { recinto: Recinto }) {
  // id de la cancha en edición, 'nueva' para agregar o null si no hay formulario abierto
  const [abierta, setAbierta] = useState<number | 'nueva' | null>(null)
  return (
    <div className="space-y-3">
      {recinto.canchas.length === 0 && abierta !== 'nueva' && <Aviso>Este recinto todavía no tiene canchas.</Aviso>}
      {recinto.canchas.map((cancha) =>
        abierta === cancha.id ? (
          <FormCancha key={cancha.id} recintoId={recinto.id} cancha={cancha} onListo={() => setAbierta(null)} />
        ) : (
          <div key={cancha.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800">
            <div className="min-w-40 flex-1">
              <div className="font-medium">
                {cancha.nombre}
                {!cancha.activa && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Desactivada</span>}
              </div>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                {[
                  NOMBRE_TIPO[cancha.tipo],
                  cancha.superficie && NOMBRE_SUPERFICIE[cancha.superficie],
                  cancha.techada && 'Techada',
                  cancha.iluminacion && 'Con iluminación',
                  `Bloques de ${cancha.duracion_bloque_min} min`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            </div>
            <div className="font-semibold tabular-nums">
              {cancha.precio_hora !== null ? `${formatoPrecio(cancha.precio_hora)} / hora` : <span className="font-normal text-slate-500">Sin precio</span>}
            </div>
            <Boton variante="secundario" onClick={() => setAbierta(cancha.id)}>
              Editar
            </Boton>
          </div>
        ),
      )}
      {abierta === 'nueva' ? (
        <FormCancha recintoId={recinto.id} onListo={() => setAbierta(null)} />
      ) : (
        <Boton variante="secundario" onClick={() => setAbierta('nueva')}>
          Agregar cancha
        </Boton>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- horario de atención

// Cada media hora entre las 06:00 y las 24:00.
const HORAS = Array.from({ length: 37 }, (_, i) => `${String(6 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)

function SeccionHorario({ recinto }: { recinto: Recinto }) {
  const guardar = useGuardarHorario(recinto.id)
  const [dias, setDias] = useState(() =>
    Array.from({ length: 7 }, (_, dia) => {
      const h = recinto.horarios_atencion.find((x) => x.dia_semana === dia)
      return { abierto: Boolean(h), abre: h ? horaCorta(h.abre) : '09:00', cierra: h ? horaCorta(h.cierra) : '23:00' }
    }),
  )
  const [error, setError] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)

  function cambiar(dia: number, cambio: Partial<(typeof dias)[number]>) {
    setGuardado(false)
    setDias(dias.map((d, i) => (i === dia ? { ...d, ...cambio } : d)))
  }

  function enviar() {
    const mal = dias.findIndex((d) => d.abierto && d.cierra <= d.abre)
    if (mal >= 0) return setError(`El ${DIAS_SEMANA[mal].toLowerCase()} cierra antes de abrir. Revisa las horas.`)
    setError(null)
    guardar.mutate(
      dias.flatMap((d, dia) => (d.abierto ? [{ dia_semana: dia, abre: d.abre, cierra: d.cierra }] : [])),
      { onSuccess: () => setGuardado(true), onError: (err) => setError(mensajeBase(err)) },
    )
  }

  const claseHora = 'h-10 rounded-lg border border-slate-300 bg-white px-2 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900'
  return (
    <div className="space-y-4">
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {ORDEN_DIAS.map((dia) => {
          const d = dias[dia]
          return (
            <div key={dia} className="flex flex-wrap items-center gap-3 py-2">
              <label className="inline-flex w-36 items-center gap-2 font-medium">
                <input type="checkbox" checked={d.abierto} onChange={(e) => cambiar(dia, { abierto: e.target.checked })} className="h-4 w-4 accent-teal-700" />
                {DIAS_SEMANA[dia]}
              </label>
              {d.abierto ? (
                <div className="flex items-center gap-2 text-sm">
                  <select aria-label={`${DIAS_SEMANA[dia]}: abre`} value={d.abre} onChange={(e) => cambiar(dia, { abre: e.target.value })} className={claseHora}>
                    {HORAS.slice(0, -1).map((h) => <option key={h}>{h}</option>)}
                  </select>
                  a
                  <select aria-label={`${DIAS_SEMANA[dia]}: cierra`} value={d.cierra} onChange={(e) => cambiar(dia, { cierra: e.target.value })} className={claseHora}>
                    {HORAS.slice(1).map((h) => <option key={h}>{h}</option>)}
                  </select>
                </div>
              ) : (
                <span className="text-sm text-slate-500 dark:text-slate-400">Cerrado</span>
              )}
            </div>
          )
        })}
      </div>
      {error && <Aviso tono="error">{error}</Aviso>}
      {guardado && !error && <Aviso tono="exito">Horario guardado.</Aviso>}
      <Boton onClick={enviar} cargando={guardar.isPending}>
        Guardar horario
      </Boton>
    </div>
  )
}

// ---------------------------------------------------------------- estado y dueño (administración general)

function SeccionEstado({ recinto }: { recinto: Recinto }) {
  const activar = useActivarPorCorreo(recinto.id)
  const cambiar = useCambiarEstado(recinto.id)
  const [correo, setCorreo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const alFallar = (err: unknown) => setError(mensajeBase(err))
  const ocupado = activar.isPending || cambiar.isPending

  function cambiarEstado(estado: 'catastro' | 'activo' | 'oculto') {
    setError(null)
    cambiar.mutate(estado, { onError: alFallar })
  }

  return (
    <div className="space-y-4">
      <dl className="grid gap-4 text-sm md:grid-cols-2">
        <div>
          <dt className="text-slate-500 dark:text-slate-400">Estado</dt>
          <dd className="text-base font-medium">{ETIQUETA_ESTADO[recinto.estado]}</dd>
        </div>
        <div>
          <dt className="text-slate-500 dark:text-slate-400">Dueño asignado</dt>
          <dd className="text-base font-medium">{recinto.dueno?.nombre_completo || (recinto.admin_id ? 'Cuenta sin nombre' : 'Ninguno')}</dd>
        </div>
      </dl>

      {recinto.estado !== 'activo' && (
        <form
          className="flex flex-wrap items-end gap-3"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (!correo.trim()) return setError('Escribe el correo con que el dueño se registró.')
            setError(null)
            activar.mutate(correo, { onSuccess: () => setCorreo(''), onError: alFallar })
          }}
        >
          <div className="min-w-64 flex-1">
            <Campo
              etiqueta={recinto.admin_id ? 'Cambiar de dueño y activar (correo de su cuenta)' : 'Correo de la cuenta del dueño'}
              name="correo"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              ayuda="El dueño debe registrarse antes en este panel o en la app."
            />
          </div>
          <Boton type="submit" cargando={activar.isPending} disabled={ocupado} className="mb-5">
            Activar recinto
          </Boton>
        </form>
      )}

      <div className="flex flex-wrap gap-3">
        {recinto.estado !== 'activo' && recinto.admin_id && (
          <Boton variante="secundario" onClick={() => cambiarEstado('activo')} disabled={ocupado}>
            Reactivar con el mismo dueño
          </Boton>
        )}
        {recinto.estado !== 'catastro' && (
          <Boton variante="secundario" onClick={() => cambiarEstado('catastro')} disabled={ocupado}>
            {recinto.estado === 'activo' ? 'Dejar de recibir reservas' : 'Volver a mostrar en el catastro'}
          </Boton>
        )}
        {recinto.estado !== 'oculto' && (
          <Boton variante="peligro" onClick={() => cambiarEstado('oculto')} disabled={ocupado}>
            Ocultar del mapa
          </Boton>
        )}
      </div>
      {error && <Aviso tono="error">{error}</Aviso>}
    </div>
  )
}

// ---------------------------------------------------------------- página

/** Lo que le falta al recinto para que alguien pueda reservar en él. */
function pendientes(recinto: Recinto): string[] {
  const faltan = []
  if (recinto.latitud === null) faltan.push('su ubicación en el mapa')
  if (!recinto.canchas.some((c) => c.activa)) faltan.push('al menos una cancha')
  else if (recinto.canchas.some((c) => c.activa && c.precio_hora === null)) faltan.push('el precio de todas sus canchas')
  if (recinto.horarios_atencion.length === 0) faltan.push('el horario de atención')
  if (recinto.estado !== 'activo') faltan.push('que la administración general lo active')
  return faltan
}

export default function RecintoConfig() {
  const id = Number(useParams().id)
  const { perfil } = useSesion()
  const recinto = useRecinto(id)

  if (recinto.isPending) return <Cargando />
  if (recinto.isError) return <Aviso tono="error">No pudimos cargar el recinto. Revisa tu conexión.</Aviso>
  if (!recinto.data) return <Aviso>No encontramos ese recinto, o no tienes permiso para verlo.</Aviso>

  const r = recinto.data
  const faltan = pendientes(r)
  return (
    <div className="space-y-6">
      <div>
        <Link to="/" className="text-sm text-teal-700 hover:underline dark:text-teal-400">
          ← Volver
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">{r.nombre}</h1>
          {r.estado === 'activo' && (
            <Link
              to={`/recintos/${r.id}/calendario`}
              className="inline-flex h-11 items-center rounded-lg bg-teal-700 px-4 font-medium text-white hover:bg-teal-800"
            >
              Ver calendario
            </Link>
          )}
        </div>
      </div>

      {faltan.length > 0 ? (
        <Aviso>
          Para recibir reservas en la app a este recinto le falta: {faltan.join('; ')}.
        </Aviso>
      ) : (
        <Aviso tono="exito">Este recinto ya recibe reservas en la app.</Aviso>
      )}

      {perfil?.rol === 'superadmin' && (
        <Seccion titulo="Activación" descripcion="Solo la administración general ve esta sección.">
          <SeccionEstado recinto={r} />
        </Seccion>
      )}
      <Seccion titulo="Datos del recinto" descripcion="Lo que ve un jugador en la ficha del recinto.">
        <FormDatos key={r.id} recinto={r} />
      </Seccion>
      <Seccion titulo="Foto" descripcion="Aparece arriba en la ficha del recinto, en la app.">
        <SeccionFoto recinto={r} />
      </Seccion>
      <Seccion titulo="Canchas y precios" descripcion="Las canchas no se borran: se desactivan y dejan de aparecer en la app.">
        <SeccionCanchas recinto={r} />
      </Seccion>
      <Seccion
        titulo="Horario de atención"
        descripcion="Los bloques para reservar parten a la hora de apertura y duran lo que indique cada cancha."
      >
        <SeccionHorario key={r.id} recinto={r} />
      </Seccion>
    </div>
  )
}

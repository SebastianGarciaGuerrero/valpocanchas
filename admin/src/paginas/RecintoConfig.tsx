import { useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react'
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
  type DatosCancha,
  type DatosRecinto,
  type Recinto,
  type Superficie,
  type TipoCancha,
} from '../lib/recintos'
import { useSesion } from '../lib/sesion'

// ---------------------------------------------------------------- borrador (datos, canchas y horario)
// Todo lo que se edita en la página vive en un borrador y se guarda junto con "Guardar cambios".
// La foto y la activación son acciones inmediatas y no pasan por el borrador.

interface BorradorDatos {
  nombre: string
  sector: string
  direccion: string
  coordenadas: string
  telefono_contacto: string
  email_contacto: string
  sitio_web: string
  descripcion: string
  horas_min_cancelacion: string
}

interface BorradorCancha {
  clave: string // id de la cancha o "nueva-N" si todavía no existe
  id?: number
  nombre: string
  tipo: TipoCancha
  superficie: Superficie | ''
  precio_hora: string
  duracion_bloque_min: 60 | 90 | 120
  techada: boolean
  iluminacion: boolean
  activa: boolean
}

interface BorradorDia {
  abierto: boolean
  abre: string
  cierra: string
}

interface Borrador {
  datos: BorradorDatos
  canchas: BorradorCancha[]
  dias: BorradorDia[]
}

function borradorDe(r: Recinto): Borrador {
  return {
    datos: {
      nombre: r.nombre,
      sector: r.sector ?? '',
      direccion: r.direccion ?? '',
      coordenadas: r.latitud !== null ? `${r.latitud}, ${r.longitud}` : '',
      telefono_contacto: r.telefono_contacto ?? '',
      email_contacto: r.email_contacto ?? '',
      sitio_web: r.sitio_web ?? '',
      descripcion: r.descripcion ?? '',
      horas_min_cancelacion: String(r.horas_min_cancelacion),
    },
    canchas: r.canchas.map((c) => ({
      clave: String(c.id),
      id: c.id,
      nombre: c.nombre,
      tipo: c.tipo,
      superficie: c.superficie ?? '',
      precio_hora: c.precio_hora === null ? '' : String(c.precio_hora),
      duracion_bloque_min: c.duracion_bloque_min,
      techada: c.techada,
      iluminacion: c.iluminacion,
      activa: c.activa,
    })),
    dias: Array.from({ length: 7 }, (_, dia) => {
      const h = r.horarios_atencion.find((x) => x.dia_semana === dia)
      return { abierto: Boolean(h), abre: h ? horaCorta(h.abre) : '09:00', cierra: h ? horaCorta(h.cierra) : '23:00' }
    }),
  }
}

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const nulo = (t: string) => t.trim() || null

/** Revisa todo el borrador. Devuelve el primer problema, escrito para la persona, o null. */
function revisar(b: Borrador): string | null {
  if (!b.datos.nombre.trim()) return 'El recinto necesita un nombre.'
  const coordenadas = leerCoordenadas(b.datos.coordenadas)
  if (typeof coordenadas === 'string') return coordenadas
  const horas = Number(b.datos.horas_min_cancelacion)
  if (b.datos.horas_min_cancelacion.trim() === '' || !Number.isInteger(horas) || horas < 0) {
    return 'Las horas de anticipación para cancelar deben ser un número entero, 0 o más.'
  }
  const nombres = new Set<string>()
  for (const c of b.canchas) {
    const nombre = c.nombre.trim()
    if (!nombre) return 'Cada cancha necesita un nombre, por ejemplo "Cancha 1".'
    if (nombres.has(nombre.toLowerCase())) return `Hay dos canchas llamadas "${nombre}". Cambia el nombre de una.`
    nombres.add(nombre.toLowerCase())
    const precio = Number(c.precio_hora)
    if (c.precio_hora.trim() !== '' && (!Number.isInteger(precio) || precio < 0)) {
      return `El precio de "${nombre}" debe ser un número entero de pesos, sin puntos. Ejemplo: 25000.`
    }
  }
  const mal = b.dias.findIndex((d) => d.abierto && d.cierra <= d.abre)
  if (mal >= 0) return `El ${DIAS_SEMANA[mal].toLowerCase()} cierra antes de abrir. Revisa el horario.`
  return null
}

/**
 * Mezcla datos nuevos de la base con el borrador. Cada parte que la persona no tocó toma el valor
 * nuevo; las partes con cambios se conservan. Una cancha nueva que ya quedó guardada se reemplaza
 * por la de la base, para no crearla dos veces.
 */
function fusionar(viejo: Borrador, nuevo: Borrador, actual: Borrador): Borrador {
  const datos = igual(actual.datos, viejo.datos) ? nuevo.datos : actual.datos
  const dias = igual(actual.dias, viejo.dias) ? nuevo.dias : actual.dias
  let canchas = nuevo.canchas
  if (!igual(actual.canchas, viejo.canchas)) {
    const recienCreadas = nuevo.canchas.filter((n) => !viejo.canchas.some((v) => v.clave === n.clave))
    canchas = actual.canchas
      .map((c) => (c.id ? c : (recienCreadas.find((n) => n.nombre === c.nombre.trim()) ?? c)))
      .concat(recienCreadas.filter((n) => !actual.canchas.some((c) => c.nombre.trim() === n.nombre)))
  }
  return { datos, canchas, dias }
}

function datosRecinto(d: BorradorDatos): DatosRecinto {
  const coordenadas = leerCoordenadas(d.coordenadas) as { latitud: number | null; longitud: number | null }
  return {
    nombre: d.nombre.trim(),
    direccion: nulo(d.direccion),
    sector: nulo(d.sector),
    ...coordenadas,
    telefono_contacto: nulo(d.telefono_contacto),
    email_contacto: nulo(d.email_contacto),
    sitio_web: nulo(d.sitio_web),
    descripcion: nulo(d.descripcion),
    horas_min_cancelacion: Number(d.horas_min_cancelacion),
  }
}

function datosCancha(c: BorradorCancha): DatosCancha {
  return {
    nombre: c.nombre.trim(),
    tipo: c.tipo,
    superficie: c.superficie || null,
    precio_hora: c.precio_hora.trim() === '' ? null : Number(c.precio_hora),
    duracion_bloque_min: c.duracion_bloque_min,
    techada: c.techada,
    iluminacion: c.iluminacion,
    activa: c.activa,
  }
}

// ---------------------------------------------------------------- datos generales

function SeccionDatos({ datos, cambiar }: { datos: BorradorDatos; cambiar: (cambio: Partial<BorradorDatos>) => void }) {
  const campo = (nombre: keyof BorradorDatos) => ({
    name: nombre,
    value: datos[nombre],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => cambiar({ [nombre]: e.target.value }),
  })
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Campo etiqueta="Nombre" required {...campo('nombre')} />
        <Campo etiqueta="Sector o cerro" placeholder="Playa Ancha" {...campo('sector')} />
        <Campo etiqueta="Dirección" {...campo('direccion')} />
        <Campo
          etiqueta="Coordenadas (latitud, longitud)"
          placeholder="-33.0472, -71.6127"
          ayuda="En Google Maps: clic derecho sobre el lugar y toca las coordenadas para copiarlas."
          {...campo('coordenadas')}
        />
        <Campo
          etiqueta="Teléfono de contacto"
          type="tel"
          placeholder="+56 9 1234 5678"
          ayuda="Se muestra en la app con botones para llamar y escribir por WhatsApp."
          {...campo('telefono_contacto')}
        />
        <Campo etiqueta="Correo de contacto" type="email" {...campo('email_contacto')} />
        <Campo etiqueta="Sitio web o Instagram" {...campo('sitio_web')} />
        <Campo
          etiqueta="Anticipación mínima para cancelar (horas)"
          type="number"
          min={0}
          ayuda="Un jugador puede cancelar su reserva hasta estas horas antes del partido."
          {...campo('horas_min_cancelacion')}
        />
      </div>
      <Area etiqueta="Descripción" {...campo('descripcion')} />
    </div>
  )
}

// ---------------------------------------------------------------- canchas

function FichaCancha({
  cancha,
  original,
  abierta,
  onAbrir,
  onCambiar,
  onQuitar,
}: {
  cancha: BorradorCancha
  original?: BorradorCancha
  abierta: boolean
  onAbrir: () => void
  onCambiar: (cambio: Partial<BorradorCancha>) => void
  onQuitar: () => void
}) {
  const id = (campo: string) => `cancha-${cancha.clave}-${campo}`
  const cambiada = !original || !igual(cancha, original)
  const precio = cancha.precio_hora.trim() === '' ? null : Number(cancha.precio_hora)

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <div className="min-w-40 flex-1">
          <div className="font-medium">
            {cancha.nombre.trim() || 'Cancha sin nombre'}
            {!cancha.activa && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Desactivada</span>}
            {!original && <span className="ml-2 rounded bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-900">Nueva</span>}
            {original && cambiada && <span className="ml-2 rounded bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-800">Con cambios</span>}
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
          {precio !== null && Number.isInteger(precio) ? `${formatoPrecio(precio)} / hora` : <span className="font-normal text-slate-500">Sin precio</span>}
        </div>
        <Boton type="button" variante="secundario" onClick={onAbrir} aria-expanded={abierta}>
          {abierta ? 'Cerrar' : 'Editar'}
        </Boton>
      </div>

      {abierta && (
        <div className="animate-aparecer space-y-4 border-t border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="grid gap-4 md:grid-cols-3">
            <Campo id={id('nombre')} etiqueta="Nombre" value={cancha.nombre} placeholder="Cancha 1" onChange={(e) => onCambiar({ nombre: e.target.value })} />
            <Selector id={id('tipo')} etiqueta="Tipo" value={cancha.tipo} onChange={(e) => onCambiar({ tipo: e.target.value as TipoCancha })}>
              {Object.entries(NOMBRE_TIPO).map(([valor, nombre]) => (
                <option key={valor} value={valor}>
                  {nombre}
                </option>
              ))}
            </Selector>
            <Selector id={id('superficie')} etiqueta="Superficie" value={cancha.superficie} onChange={(e) => onCambiar({ superficie: e.target.value as Superficie | '' })}>
              <option value="">Sin información</option>
              {Object.entries(NOMBRE_SUPERFICIE).map(([valor, nombre]) => (
                <option key={valor} value={valor}>
                  {nombre}
                </option>
              ))}
            </Selector>
            <Campo
              id={id('precio')}
              etiqueta="Precio por hora (pesos)"
              type="number"
              min={0}
              step={500}
              value={cancha.precio_hora}
              placeholder="25000"
              onChange={(e) => onCambiar({ precio_hora: e.target.value })}
            />
            <Selector
              id={id('duracion')}
              etiqueta="Duración de cada bloque"
              value={cancha.duracion_bloque_min}
              onChange={(e) => onCambiar({ duracion_bloque_min: Number(e.target.value) as 60 | 90 | 120 })}
            >
              <option value={60}>1 hora</option>
              <option value={90}>1 hora y media</option>
              <option value={120}>2 horas</option>
            </Selector>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <label className="inline-flex min-h-11 items-center gap-2">
              <input type="checkbox" checked={cancha.techada} onChange={(e) => onCambiar({ techada: e.target.checked })} className="h-4 w-4 accent-teal-700" /> Techada
            </label>
            <label className="inline-flex min-h-11 items-center gap-2">
              <input type="checkbox" checked={cancha.iluminacion} onChange={(e) => onCambiar({ iluminacion: e.target.checked })} className="h-4 w-4 accent-teal-700" /> Con
              iluminación
            </label>
            {original && (
              <label className="inline-flex min-h-11 items-center gap-2">
                <input type="checkbox" checked={cancha.activa} onChange={(e) => onCambiar({ activa: e.target.checked })} className="h-4 w-4 accent-teal-700" /> Disponible
                (desmarca para desactivarla)
              </label>
            )}
          </div>
          {!original && (
            <Boton type="button" variante="secundario" onClick={onQuitar}>
              Quitar esta cancha nueva
            </Boton>
          )}
        </div>
      )}
    </div>
  )
}

function SeccionCanchas({
  canchas,
  originales,
  setCanchas,
}: {
  canchas: BorradorCancha[]
  originales: BorradorCancha[]
  setCanchas: (canchas: BorradorCancha[]) => void
}) {
  const [abiertas, setAbiertas] = useState<Set<string>>(() => new Set())
  const alternar = (clave: string) =>
    setAbiertas((a) => {
      const nuevas = new Set(a)
      if (nuevas.has(clave)) nuevas.delete(clave)
      else nuevas.add(clave)
      return nuevas
    })

  function agregar() {
    const clave = `nueva-${Date.now()}`
    setCanchas([
      ...canchas,
      {
        clave,
        nombre: `Cancha ${canchas.length + 1}`,
        tipo: 'baby_futbol',
        superficie: '',
        precio_hora: '',
        duracion_bloque_min: 60,
        techada: false,
        iluminacion: false,
        activa: true,
      },
    ])
    setAbiertas((a) => new Set(a).add(clave))
  }

  return (
    <div className="space-y-3">
      {canchas.length === 0 && <Aviso>Este recinto todavía no tiene canchas.</Aviso>}
      {canchas.map((cancha) => (
        <FichaCancha
          key={cancha.clave}
          cancha={cancha}
          original={originales.find((o) => o.clave === cancha.clave)}
          abierta={abiertas.has(cancha.clave)}
          onAbrir={() => alternar(cancha.clave)}
          onCambiar={(cambio) => setCanchas(canchas.map((c) => (c.clave === cancha.clave ? { ...c, ...cambio } : c)))}
          onQuitar={() => setCanchas(canchas.filter((c) => c.clave !== cancha.clave))}
        />
      ))}
      <Boton type="button" variante="secundario" onClick={agregar}>
        Agregar cancha
      </Boton>
    </div>
  )
}

// ---------------------------------------------------------------- horario de atención

// Cada media hora entre las 06:00 y las 24:00.
const HORAS = Array.from({ length: 37 }, (_, i) => `${String(6 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)

function SeccionHorario({ dias, setDias }: { dias: BorradorDia[]; setDias: (dias: BorradorDia[]) => void }) {
  const cambiar = (dia: number, cambio: Partial<BorradorDia>) => setDias(dias.map((d, i) => (i === dia ? { ...d, ...cambio } : d)))
  const claseHora = 'h-11 rounded-lg border border-slate-300 bg-white px-2 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900'
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {ORDEN_DIAS.map((dia) => {
        const d = dias[dia]
        return (
          <div key={dia} className="flex flex-wrap items-center gap-3 py-2">
            <label className="inline-flex min-h-11 w-36 items-center gap-2 font-medium">
              <input type="checkbox" checked={d.abierto} onChange={(e) => cambiar(dia, { abierto: e.target.checked })} className="h-4 w-4 accent-teal-700" />
              {DIAS_SEMANA[dia]}
            </label>
            {d.abierto ? (
              <div className="flex items-center gap-2 text-sm">
                <select aria-label={`${DIAS_SEMANA[dia]}: abre`} value={d.abre} onChange={(e) => cambiar(dia, { abre: e.target.value })} className={claseHora}>
                  {HORAS.slice(0, -1).map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
                a
                <select aria-label={`${DIAS_SEMANA[dia]}: cierra`} value={d.cierra} onChange={(e) => cambiar(dia, { cierra: e.target.value })} className={claseHora}>
                  {HORAS.slice(1).map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </div>
            ) : (
              <span className="text-sm text-slate-500 dark:text-slate-400">Cerrado</span>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------- editor con un solo "Guardar cambios"

function EditorRecinto({ recinto, foto, activacion }: { recinto: Recinto; foto: ReactNode; activacion: ReactNode }) {
  const original = useMemo(() => borradorDe(recinto), [recinto])
  const [borrador, setBorrador] = useState(original)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const guardarRecinto = useGuardarRecinto(recinto.id)
  const guardarCancha = useGuardarCancha(recinto.id)
  const guardarHorario = useGuardarHorario(recinto.id)

  // Cuando llegan datos nuevos de la base: después de guardar todo, el borrador parte de ellos.
  // Si el guardado quedó a medias, se conservan las partes que la persona todavía no guarda.
  const [base, setBase] = useState(original)
  const [reiniciar, setReiniciar] = useState(false)
  if (!igual(base, original)) {
    setBase(original)
    setBorrador(reiniciar ? original : fusionar(base, original, borrador))
    if (reiniciar) setReiniciar(false)
  }

  const cambiosDatos = !igual(borrador.datos, original.datos)
  const cambiosCanchas = !igual(borrador.canchas, original.canchas)
  const cambiosHorario = !igual(borrador.dias, original.dias)
  const hayCambios = cambiosDatos || cambiosCanchas || cambiosHorario
  const partes = [cambiosDatos && 'datos', cambiosCanchas && 'canchas', cambiosHorario && 'horario'].filter(Boolean)

  // Si hay cambios sin guardar, el navegador pregunta antes de cerrar o recargar la pestaña.
  useEffect(() => {
    if (!hayCambios) return
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [hayCambios])

  function editar(cambio: (b: Borrador) => Borrador) {
    setGuardado(false)
    setError(null)
    setBorrador(cambio)
  }

  async function guardar() {
    const problema = revisar(borrador)
    if (problema) return setError(problema)
    setError(null)
    setGuardando(true)
    let paso = 'los datos del recinto'
    try {
      if (cambiosDatos) await guardarRecinto.mutateAsync(datosRecinto(borrador.datos))
      for (const cancha of borrador.canchas) {
        const antes = original.canchas.find((c) => c.clave === cancha.clave)
        if (antes && igual(antes, cancha)) continue
        paso = `la cancha "${cancha.nombre.trim()}"`
        await guardarCancha.mutateAsync({ id: cancha.id, datos: datosCancha(cancha) })
      }
      if (cambiosHorario) {
        paso = 'el horario'
        await guardarHorario.mutateAsync(
          borrador.dias.flatMap((d, dia) => (d.abierto ? [{ dia_semana: dia, abre: d.abre, cierra: d.cierra }] : [])),
        )
      }
      setGuardado(true)
      setReiniciar(true)
    } catch (err) {
      setError(`No se pudo guardar ${paso}: ${mensajeBase(err)} Lo anterior quedó guardado.`)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="space-y-6 pb-4">
      {activacion}
      <Seccion titulo="Datos del recinto" descripcion="Lo que ve un jugador en la ficha del recinto.">
        <SeccionDatos datos={borrador.datos} cambiar={(cambio) => editar((b) => ({ ...b, datos: { ...b.datos, ...cambio } }))} />
      </Seccion>
      <Seccion titulo="Foto" descripcion="Aparece arriba en la ficha del recinto, en la app. La foto se guarda apenas la eliges.">
        {foto}
      </Seccion>
      <Seccion titulo="Canchas y precios" descripcion="Las canchas no se borran: se desactivan y dejan de aparecer en la app.">
        <SeccionCanchas
          canchas={borrador.canchas}
          originales={original.canchas}
          setCanchas={(canchas) => editar((b) => ({ ...b, canchas }))}
        />
      </Seccion>
      <Seccion titulo="Horario de atención" descripcion="Los bloques para reservar parten a la hora de apertura y duran lo que indique cada cancha.">
        <SeccionHorario dias={borrador.dias} setDias={(dias) => editar((b) => ({ ...b, dias }))} />
      </Seccion>

      {/* Barra fija: un solo botón guarda datos, canchas y horario. */}
      <div className="sticky bottom-0 z-10 -mx-2 rounded-t-2xl border border-b-0 border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm" role="status">
            {hayCambios ? (
              <span className="inline-flex items-center gap-2 font-medium text-amber-800 dark:text-amber-300">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-current" aria-hidden />
                Cambios sin guardar en {partes.join(', ')}
              </span>
            ) : guardado ? (
              <span className="inline-flex items-center gap-2 font-medium text-teal-800 dark:text-teal-300">
                <span className="h-2.5 w-2.5 rounded-full bg-current" aria-hidden />
                Todo guardado
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">Sin cambios</span>
            )}
          </div>
          <div className="flex gap-3">
            <Boton type="button" variante="secundario" disabled={!hayCambios || guardando} onClick={() => editar(() => original)}>
              Descartar
            </Boton>
            <Boton type="button" onClick={guardar} cargando={guardando} disabled={!hayCambios}>
              Guardar cambios
            </Boton>
          </div>
        </div>
        {error && (
          <div className="mt-3">
            <Aviso tono="error">{error}</Aviso>
          </div>
        )}
      </div>
    </div>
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

      <EditorRecinto
        key={r.id}
        recinto={r}
        foto={<SeccionFoto recinto={r} />}
        activacion={
          perfil?.rol === 'superadmin' && (
            <Seccion titulo="Activación" descripcion="Solo la administración general ve esta sección. Estos botones actúan al instante.">
              <SeccionEstado recinto={r} />
            </Seccion>
          )
        }
      />
    </div>
  )
}

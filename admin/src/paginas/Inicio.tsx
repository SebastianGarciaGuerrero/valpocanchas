import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Aviso, Silueta } from '../componentes/ui'
import { diaCorto, fechaChile, horaChile } from '../lib/fechas'
import { ETIQUETA_ESTADO, type EstadoRecinto } from '../lib/recintos'
import { leerTodo } from '../lib/paginas'
import { titular, useCalendarioEnVivo, usePendientesPorRecinto, type PendientesRecinto } from '../lib/reservas'
import { useSesion } from '../lib/sesion'
import { supabase } from '../lib/supabase'

interface RecintoResumen {
  id: number
  nombre: string
  sector: string | null
  latitud: number | null
  estado: EstadoRecinto
  fuente: string
  canchas: { count: number }[]
}

const ESTILO_ESTADO: Record<EstadoRecinto, string> = {
  catastro: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  activo: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200',
  oculto: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
}

// Nombre de cada fuente del catastro (en la base se guarda un código).
const NOMBRE_FUENTE: Record<string, string> = { ind: 'IND', osm: 'OpenStreetMap', municipal: 'Municipalidad', manual: 'Manual' }

type Filtro = EstadoRecinto | 'todos' | 'sin_ubicacion'

/** Sin coordenadas, la app no lo muestra: hay que pegarlas en la configuración del recinto. */
const faltaUbicacion = (r: RecintoResumen) => r.latitud === null && r.estado !== 'oculto'

const CLASE_ENLACE = 'font-medium text-teal-700 hover:underline dark:text-teal-400'
const CLASE_BOTON = 'inline-flex h-11 items-center rounded-lg bg-teal-700 px-4 font-medium text-white hover:bg-teal-800'

function useRecintos(soloMios: boolean, idUsuario?: string) {
  return useQuery({
    queryKey: ['recintos', soloMios ? idUsuario : 'todos'],
    queryFn: () =>
      leerTodo<RecintoResumen>((desde, hasta) => {
        let consulta = supabase.from('recintos').select('id, nombre, sector, latitud, estado, fuente, canchas(count)')
        if (soloMios && idUsuario) consulta = consulta.eq('admin_id', idUsuario)
        return consulta.order('nombre').order('id').range(desde, hasta)
      }),
  })
}

function Estado({ estado }: { estado: EstadoRecinto }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${ESTILO_ESTADO[estado]}`}>{ETIQUETA_ESTADO[estado]}</span>
}

function Cifra({ valor, etiqueta }: { valor: number; etiqueta: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="text-3xl font-semibold tabular-nums">{valor}</div>
      <div className="text-sm text-slate-500 dark:text-slate-400">{etiqueta}</div>
    </div>
  )
}

const enlaceSolicitudes = (recintoId: number) => `/recintos/${recintoId}/calendario#solicitudes`

/** Contador de solicitudes por responder. Lleva número y texto, no solo color. */
function Contador({ total }: { total: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-100">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
        <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {total} {total === 1 ? 'solicitud' : 'solicitudes'}
    </span>
  )
}

/**
 * Aviso arriba del inicio: solicitudes que esperan respuesta, con acceso directo a cada recinto.
 * Se actualiza solo (Realtime sobre reservas) y pone el total en el título de la pestaña.
 */
function AvisoSolicitudes({ pendientes, nombres }: { pendientes: PendientesRecinto[]; nombres: Map<number, string> }) {
  const total = pendientes.reduce((s, p) => s + p.total, 0)
  useEffect(() => {
    const titulo = 'ValpoCanchas · Panel'
    document.title = total > 0 ? `(${total}) ${titulo}` : titulo
    return () => {
      document.title = titulo
    }
  }, [total])
  if (total === 0) return null

  return (
    <section
      aria-live="polite"
      className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-5 dark:border-amber-700 dark:bg-amber-950/40"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Contador total={total} />
        <h2 className="text-lg font-semibold">
          {total === 1 ? 'Tienes 1 solicitud de reserva por responder' : `Tienes ${total} solicitudes de reserva por responder`}
        </h2>
      </div>
      <ul className="mt-4 divide-y divide-amber-200 dark:divide-amber-900/60">
        {pendientes.map((p) => (
          <li key={p.recintoId} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-48">
              <div className="font-medium">
                {nombres.get(p.recintoId) ?? 'Recinto'} · {p.total} {p.total === 1 ? 'solicitud' : 'solicitudes'}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-300">
                Próxima: {titular(p.proxima)}, {diaCorto(fechaChile(p.proxima.inicio))} a las {horaChile(p.proxima.inicio)}
                {p.proxima.cancha?.nombre ? ` · ${p.proxima.cancha.nombre}` : ''}
              </div>
            </div>
            <Link to={enlaceSolicitudes(p.recintoId)} className={CLASE_BOTON}>
              Responder
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Administración general: todo el catastro, con búsqueda. */
function Catastro({ recintos, pendientes }: { recintos: RecintoResumen[]; pendientes: Map<number, PendientesRecinto> }) {
  const [busqueda, setBusqueda] = useState('')
  const [estado, setEstado] = useState<Filtro>('todos')
  const aguja = busqueda.trim().toLowerCase()
  const visibles = recintos.filter(
    (r) =>
      (estado === 'todos' || (estado === 'sin_ubicacion' ? faltaUbicacion(r) : r.estado === estado)) &&
      (!aguja || r.nombre.toLowerCase().includes(aguja) || (r.sector ?? '').toLowerCase().includes(aguja)),
  )
  const claseControl = 'h-11 rounded-lg border border-slate-300 bg-white px-3 dark:border-slate-700 dark:bg-slate-900'
  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Cifra valor={recintos.length} etiqueta="Recintos" />
        <Cifra valor={recintos.filter((r) => r.estado === 'activo').length} etiqueta="Reciben reservas" />
        <Cifra valor={recintos.reduce((s, r) => s + (r.canchas[0]?.count ?? 0), 0)} etiqueta="Canchas" />
        <Cifra valor={recintos.filter((r) => r.estado === 'catastro').length} etiqueta="Por activar" />
      </div>
      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Buscar recinto"
          placeholder="Buscar por nombre o sector"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className={`min-w-56 flex-1 ${claseControl}`}
        />
        <select aria-label="Filtrar por estado" value={estado} onChange={(e) => setEstado(e.target.value as Filtro)} className={claseControl}>
          <option value="todos">Todos los estados</option>
          {Object.entries(ETIQUETA_ESTADO).map(([valor, nombre]) => (
            <option key={valor} value={valor}>
              {nombre}
            </option>
          ))}
          <option value="sin_ubicacion">Falta ubicación ({recintos.filter(faltaUbicacion).length})</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Recinto</th>
              <th className="px-4 py-3 font-medium">Sector</th>
              <th className="px-4 py-3 font-medium">Canchas</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Fuente</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibles.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/recintos/${r.id}`} className={CLASE_ENLACE}>
                      {r.nombre}
                    </Link>
                    {faltaUbicacion(r) && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                        Falta ubicación
                      </span>
                    )}
                    {pendientes.has(r.id) && (
                      <Link to={enlaceSolicitudes(r.id)} aria-label={`Responder solicitudes de ${r.nombre}`}>
                        <Contador total={pendientes.get(r.id)!.total} />
                      </Link>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{r.sector ?? '—'}</td>
                <td className="px-4 py-3">{r.canchas[0]?.count ?? 0}</td>
                <td className="px-4 py-3">
                  <Estado estado={r.estado} />
                </td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{NOMBRE_FUENTE[r.fuente] ?? r.fuente}</td>
              </tr>
            ))}
            {visibles.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  Ningún recinto coincide con la búsqueda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* Licencia ODbL: la atribución va donde aparecen datos de OpenStreetMap. */}
      {recintos.some((r) => r.fuente === 'osm') && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Los recintos de fuente OpenStreetMap: ©{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">
            OpenStreetMap contributors
          </a>{' '}
          (licencia ODbL).
        </p>
      )}
    </>
  )
}

/** Dueño: sus recintos, con acceso directo al calendario y a la configuración. */
function MisRecintos({ recintos, pendientes }: { recintos: RecintoResumen[]; pendientes: Map<number, PendientesRecinto> }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {recintos.map((r) => (
        <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{r.nombre}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {[r.sector, `${r.canchas[0]?.count ?? 0} canchas`].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Estado estado={r.estado} />
              {pendientes.has(r.id) && <Contador total={pendientes.get(r.id)!.total} />}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {r.estado === 'activo' && (
              <Link to={pendientes.has(r.id) ? enlaceSolicitudes(r.id) : `/recintos/${r.id}/calendario`} className={CLASE_BOTON}>
                {pendientes.has(r.id) ? 'Responder solicitudes' : 'Calendario y solicitudes'}
              </Link>
            )}
            <Link to={`/recintos/${r.id}`} className={CLASE_ENLACE}>
              Configurar recinto
            </Link>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Inicio() {
  const { perfil, sesion } = useSesion()
  const esSuper = perfil?.rol === 'superadmin'
  const recintos = useRecintos(!esSuper, sesion?.user.id)
  const pendientes = usePendientesPorRecinto()
  useCalendarioEnVivo()

  if (perfil?.rol === 'jugador') {
    return (
      <div className="max-w-xl space-y-4">
        <h1 className="text-2xl font-semibold">Hola, {perfil.nombre_completo.split(' ')[0] || 'jugador'}</h1>
        <Aviso>
          Tu cuenta es de jugador: las canchas se buscan y se reservan desde la app ValpoCanchas. Si administras un recinto,
          pide a la administración que lo active y te lo asigne; después verás aquí su calendario.
        </Aviso>
      </div>
    )
  }

  const lista = recintos.data ?? []
  const porRecinto = pendientes.data ?? new Map<number, PendientesRecinto>()
  const nombres = new Map(lista.map((r) => [r.id, r.nombre]))
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{esSuper ? 'Catastro de recintos' : 'Mis recintos'}</h1>
        {esSuper && (
          <Link to="/recintos/nuevo" className={CLASE_BOTON}>
            Nuevo recinto
          </Link>
        )}
      </div>
      <AvisoSolicitudes pendientes={[...porRecinto.values()]} nombres={nombres} />
      {recintos.isPending && <Silueta que="los recintos" className="h-16" cantidad={6} />}
      {recintos.isError && <Aviso tono="error">No pudimos cargar los recintos. Revisa tu conexión.</Aviso>}
      {recintos.isSuccess && lista.length === 0 && <Aviso>{esSuper ? 'El catastro está vacío.' : 'Todavía no tienes recintos asignados.'}</Aviso>}
      {lista.length > 0 && (esSuper ? <Catastro recintos={lista} pendientes={porRecinto} /> : <MisRecintos recintos={lista} pendientes={porRecinto} />)}
    </div>
  )
}

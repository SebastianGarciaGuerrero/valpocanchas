import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { Aviso } from '../componentes/ui'
import { ETIQUETA_ESTADO, type EstadoRecinto } from '../lib/recintos'
import { useSesion } from '../lib/sesion'
import { supabase } from '../lib/supabase'

interface RecintoResumen {
  id: number
  nombre: string
  sector: string | null
  estado: EstadoRecinto
  fuente: string
  canchas: { count: number }[]
}

const ESTILO_ESTADO: Record<EstadoRecinto, string> = {
  catastro: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  activo: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200',
  oculto: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
}

const CLASE_ENLACE = 'font-medium text-teal-700 hover:underline dark:text-teal-400'
const CLASE_BOTON = 'inline-flex h-11 items-center rounded-lg bg-teal-700 px-4 font-medium text-white hover:bg-teal-800'

function useRecintos(soloMios: boolean, idUsuario?: string) {
  return useQuery({
    queryKey: ['recintos', soloMios ? idUsuario : 'todos'],
    queryFn: async () => {
      let consulta = supabase.from('recintos').select('id, nombre, sector, estado, fuente, canchas(count)').order('nombre')
      if (soloMios && idUsuario) consulta = consulta.eq('admin_id', idUsuario)
      const { data, error } = await consulta
      if (error) throw error
      return data as RecintoResumen[]
    },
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

/** Administración general: todo el catastro, con búsqueda. */
function Catastro({ recintos }: { recintos: RecintoResumen[] }) {
  const [busqueda, setBusqueda] = useState('')
  const [estado, setEstado] = useState<EstadoRecinto | 'todos'>('todos')
  const aguja = busqueda.trim().toLowerCase()
  const visibles = recintos.filter(
    (r) =>
      (estado === 'todos' || r.estado === estado) &&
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
        <select aria-label="Filtrar por estado" value={estado} onChange={(e) => setEstado(e.target.value as EstadoRecinto | 'todos')} className={claseControl}>
          <option value="todos">Todos los estados</option>
          {Object.entries(ETIQUETA_ESTADO).map(([valor, nombre]) => (
            <option key={valor} value={valor}>
              {nombre}
            </option>
          ))}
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
                  <Link to={`/recintos/${r.id}`} className={CLASE_ENLACE}>
                    {r.nombre}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{r.sector ?? '—'}</td>
                <td className="px-4 py-3">{r.canchas[0]?.count ?? 0}</td>
                <td className="px-4 py-3">
                  <Estado estado={r.estado} />
                </td>
                <td className="px-4 py-3 uppercase text-slate-500 dark:text-slate-400">{r.fuente}</td>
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
    </>
  )
}

/** Dueño: sus recintos, con acceso directo al calendario y a la configuración. */
function MisRecintos({ recintos }: { recintos: RecintoResumen[] }) {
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
            <Estado estado={r.estado} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {r.estado === 'activo' && (
              <Link to={`/recintos/${r.id}/calendario`} className={CLASE_BOTON}>
                Calendario y solicitudes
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
  const { perfil } = useSesion()
  const esSuper = perfil?.rol === 'superadmin'
  const recintos = useRecintos(!esSuper, perfil?.id)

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
      {recintos.isPending && <p className="text-slate-500">Cargando recintos…</p>}
      {recintos.isError && <Aviso tono="error">No pudimos cargar los recintos. Revisa tu conexión.</Aviso>}
      {recintos.isSuccess && lista.length === 0 && <Aviso>{esSuper ? 'El catastro está vacío.' : 'Todavía no tienes recintos asignados.'}</Aviso>}
      {lista.length > 0 && (esSuper ? <Catastro recintos={lista} /> : <MisRecintos recintos={lista} />)}
    </div>
  )
}

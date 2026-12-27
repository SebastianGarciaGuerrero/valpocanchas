import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { Aviso, Boton, BotonConfirmar, Campo, Cargando, Seccion, Selector, Silueta, Telefono } from '../componentes/ui'
import { CLUBES } from '../datos/clubes'
import { mensajeBase } from '../lib/errores'
import { diaCorto, diaLargo, DIAS_SEMANA, diaSemana, fechaChile, formatoPrecio, horaChile, horaCorta, lunesDe, ORDEN_DIAS, sumarDias } from '../lib/fechas'
import { useRecinto, type Cancha, type Recinto } from '../lib/recintos'
import {
  titular,
  useBloquear,
  useCalendarioEnVivo,
  useCrearHoraFija,
  useHorasFijas,
  usePendientes,
  useResponder,
  useSemana,
  useTerminarHoraFija,
  type Bloque,
  type Reserva,
} from '../lib/reservas'

// Cada estado lleva su palabra además del color (rojo y verde solos no bastan).
const ESTILO_CELDA = {
  libre: 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200',
  pendiente: 'border-amber-300 bg-amber-100 text-amber-950 hover:bg-amber-200 dark:border-amber-800 dark:bg-amber-900/50 dark:text-amber-100',
  reservada: 'border-rose-300 bg-rose-100 text-rose-950 hover:bg-rose-200 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-100',
  fija: 'border-rose-300 bg-rose-100 text-rose-950 hover:bg-rose-200 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-100',
  bloqueada: 'border-slate-300 bg-slate-200 text-slate-800 hover:bg-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
}

function clase(r: Reserva): keyof typeof ESTILO_CELDA {
  if (r.tipo === 'bloqueo') return 'bloqueada'
  if (r.tipo === 'fija') return 'fija'
  return r.estado === 'pendiente' ? 'pendiente' : 'reservada'
}

const PALABRA = { libre: 'Libre', pendiente: 'Pendiente', reservada: 'Reservada', fija: 'Hora fija', bloqueada: 'Bloqueada' }

// Columna de horas fija al desplazar la grilla hacia el lado (celular). Fondo igual al de la sección.
const CLASE_HORA = 'sticky left-0 z-[1] bg-white dark:bg-slate-900'

const rango = (inicio: string, fin: string) => `${horaChile(inicio)} a ${horaChile(fin)}`
const seTraslapan = (r: Reserva, b: Bloque) => new Date(r.inicio) < new Date(b.fin) && new Date(r.fin) > new Date(b.inicio)

// ---------------------------------------------------------------- diálogo

function Dialogo({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  // <dialog> nativo: el navegador mueve el foco adentro, no lo deja salir y cierra con Escape.
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const elemento = dialogo.current!
    const antes = document.activeElement
    elemento.showModal()
    return () => {
      elemento.close()
      if (antes instanceof HTMLElement) antes.focus()
    }
  }, [])
  return (
    <dialog
      ref={dialogo}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault()
        onCerrar()
      }}
      // El contenido cubre toda la caja: un clic en el propio <dialog> cayó en el fondo.
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white text-slate-900 shadow-xl dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="p-6">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        <div className="mt-4 space-y-4">{children}</div>
      </div>
    </dialog>
  )
}

/** Detalle de un bloque: según su estado ofrece aprobar, rechazar, anular, bloquear o desbloquear. */
function DetalleBloque({ cancha, bloque, reserva, onCerrar }: { cancha: Cancha; bloque: Bloque; reserva?: Reserva; onCerrar: () => void }) {
  const responder = useResponder()
  const bloquear = useBloquear()
  const [nota, setNota] = useState('')
  const [error, setError] = useState<string | null>(null)
  const opciones = { onSuccess: onCerrar, onError: (err: unknown) => setError(mensajeBase(err)) }
  const ocupado = responder.isPending || bloquear.isPending
  const cuando = `${diaLargo(fechaChile(bloque.inicio))}, ${rango(reserva?.inicio ?? bloque.inicio, reserva?.fin ?? bloque.fin)}`

  return (
    <Dialogo titulo={reserva ? PALABRA[clase(reserva)] : 'Bloque libre'} onCerrar={onCerrar}>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        {cancha.nombre} · {cuando}
      </p>

      {reserva && (
        <dl className="space-y-1 text-sm">
          <div className="text-base font-medium">{titular(reserva)}</div>
          {reserva.tipo !== 'bloqueo' && reserva.jugador?.telefono && <div>Teléfono: <Telefono numero={reserva.jugador.telefono} /></div>}
        </dl>
      )}

      {!reserva && (
        <Campo etiqueta="Motivo del bloqueo (opcional)" name="nota" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Mantención" />
      )}
      {error && <Aviso tono="error">{error}</Aviso>}

      <div className="flex flex-wrap gap-3">
        {!reserva && (
          <Boton
            cargando={bloquear.isPending}
            onClick={() => bloquear.mutate({ canchaId: cancha.id, inicio: bloque.inicio, fin: bloque.fin, nota }, opciones)}
          >
            Bloquear esta hora
          </Boton>
        )}
        {reserva?.estado === 'pendiente' && (
          <>
            <Boton cargando={responder.isPending} onClick={() => responder.mutate({ id: reserva.id, estado: 'confirmada' }, opciones)}>
              Aprobar
            </Boton>
            <BotonConfirmar
              pregunta={`¿Rechazar a ${titular(reserva)}?`}
              confirmar="Sí, rechazar"
              disabled={ocupado}
              cargando={responder.isPending}
              onConfirmar={() => responder.mutate({ id: reserva.id, estado: 'rechazada' }, opciones)}
            >
              Rechazar
            </BotonConfirmar>
          </>
        )}
        {reserva?.estado === 'confirmada' && reserva.tipo === 'bloqueo' && (
          <Boton variante="peligro" cargando={responder.isPending} onClick={() => responder.mutate({ id: reserva.id, estado: 'cancelada' }, opciones)}>
            Desbloquear
          </Boton>
        )}
        {/* Anular afecta a un jugador o a un equipo: se confirma antes. */}
        {reserva?.estado === 'confirmada' && reserva.tipo !== 'bloqueo' && (
          <BotonConfirmar
            pregunta={reserva.tipo === 'fija' ? '¿Liberar esta fecha?' : `¿Anular la reserva de ${titular(reserva)}?`}
            confirmar={reserva.tipo === 'fija' ? 'Sí, liberar' : 'Sí, anular'}
            cargando={responder.isPending}
            onConfirmar={() => responder.mutate({ id: reserva.id, estado: 'cancelada' }, opciones)}
          >
            {reserva.tipo === 'fija' ? 'Liberar solo esta fecha' : 'Anular reserva'}
          </BotonConfirmar>
        )}
        <Boton variante="secundario" onClick={onCerrar} disabled={ocupado}>
          Cerrar
        </Boton>
      </div>
    </Dialogo>
  )
}

// ---------------------------------------------------------------- solicitudes pendientes

function Pendientes({ recintoId }: { recintoId: number }) {
  const pendientes = usePendientes(recintoId)
  const responder = useResponder()
  const [error, setError] = useState<string | null>(null)
  const lista = pendientes.data ?? []
  const responderA = (id: number, estado: 'confirmada' | 'rechazada') => {
    setError(null)
    responder.mutate({ id, estado }, { onError: (err) => setError(mensajeBase(err)) })
  }

  return (
    <div id="solicitudes" className="scroll-mt-6">
    <Seccion titulo={`Solicitudes por responder (${lista.length})`} descripcion="Una solicitud ya ocupa su bloque: si la rechazas, la hora queda libre de nuevo.">
      {lista.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No hay solicitudes pendientes.</p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {lista.map((r) => (
            <li key={r.id} className="flex animate-aparecer flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-48 flex-1">
                <div className="font-medium">{titular(r)}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">
                  {[r.cancha?.nombre, diaLargo(fechaChile(r.inicio)), rango(r.inicio, r.fin)].filter(Boolean).join(' · ')}
                  {r.jugador?.telefono && <> · <Telefono numero={r.jugador.telefono} /></>}
                </div>
              </div>
              <Boton disabled={responder.isPending} onClick={() => responderA(r.id, 'confirmada')}>
                Aprobar
              </Boton>
              <BotonConfirmar
                pregunta={`¿Rechazar a ${titular(r)}?`}
                confirmar="Sí, rechazar"
                disabled={responder.isPending}
                onConfirmar={() => responderA(r.id, 'rechazada')}
              >
                Rechazar
              </BotonConfirmar>
            </li>
          ))}
        </ul>
      )}
      {error && <div className="mt-3"><Aviso tono="error">{error}</Aviso></div>}
    </Seccion>
    </div>
  )
}

// ---------------------------------------------------------------- resumen de la semana

/** Ocupación e ingresos estimados de la cancha en la semana, sobre los mismos datos de la grilla. */
function ResumenSemana({ cancha, lunes }: { cancha: Cancha; lunes: string }) {
  const semana = useSemana(cancha.id, lunes)
  if (!semana.data) return null
  const bloques = semana.data.flatMap((d) => d.bloques.map((b) => d.reservas.find((r) => seTraslapan(r, b))))
  const bloqueados = bloques.filter((r) => r?.tipo === 'bloqueo').length
  const ocupados = bloques.filter((r) => r && r.tipo !== 'bloqueo' && r.estado === 'confirmada').length
  // Solo las que todavía se pueden responder: así la cifra coincide con "Solicitudes por responder".
  const pendientes = bloques.filter((r) => r?.estado === 'pendiente' && new Date(r.inicio).getTime() > semana.dataUpdatedAt).length
  const ofrecidos = bloques.length - bloqueados
  const ocupacion = ofrecidos > 0 ? Math.round((ocupados / ofrecidos) * 100) : 0
  const ingresos = cancha.precio_hora !== null ? (ocupados * cancha.precio_hora * cancha.duracion_bloque_min) / 60 : null

  const cifras = [
    { valor: `${ocupacion}%`, etiqueta: 'Ocupación', detalle: `${ocupados} de ${ofrecidos} bloques` },
    { valor: String(ocupados), etiqueta: 'Reservas confirmadas', detalle: 'Incluye horas fijas' },
    { valor: String(pendientes), etiqueta: 'Por responder', detalle: 'Solicitudes de esta semana' },
    { valor: ingresos !== null ? formatoPrecio(ingresos) : '—', etiqueta: 'Ingresos estimados', detalle: ingresos !== null ? 'Según el precio por hora' : 'Falta el precio de la cancha' },
  ]
  return (
    <dl className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
      {cifras.map((c) => (
        <div key={c.etiqueta} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
          <dt className="text-sm text-slate-500 dark:text-slate-400">{c.etiqueta}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{c.valor}</dd>
          <dd className="text-xs text-slate-500 dark:text-slate-400">{c.detalle}</dd>
        </div>
      ))}
    </dl>
  )
}

// ---------------------------------------------------------------- grilla semanal

function Grilla({ cancha, lunes }: { cancha: Cancha; lunes: string }) {
  const semana = useSemana(cancha.id, lunes)
  const [abierto, setAbierto] = useState<{ bloque: Bloque; reserva?: Reserva } | null>(null)
  const contenedor = useRef<HTMLDivElement>(null)
  const cargada = semana.isSuccess

  // En el celular la semana no cabe: la grilla se desplaza sola hasta el día de hoy
  // (la columna de horas queda fija a la izquierda).
  useEffect(() => {
    const caja = contenedor.current
    const columnaHoy = caja?.querySelector<HTMLElement>('[data-hoy]')
    if (!caja || !columnaHoy || caja.scrollWidth <= caja.clientWidth) return
    const anchoHoras = caja.querySelector<HTMLElement>('th')?.offsetWidth ?? 64
    caja.scrollLeft += columnaHoy.getBoundingClientRect().left - caja.getBoundingClientRect().left - anchoHoras - 4
  }, [cargada])

  if (semana.isPending) return <Silueta que="la semana" className="h-14" cantidad={8} />
  if (semana.isError) return <Aviso tono="error">No pudimos cargar el calendario. Revisa tu conexión.</Aviso>

  const dias = semana.data
  const horas = [...new Set(dias.flatMap((d) => d.bloques.map((b) => horaChile(b.inicio))))].sort()
  if (horas.length === 0) {
    return <Aviso>Esta cancha no tiene bloques esta semana. Revisa el horario de atención en la configuración del recinto.</Aviso>
  }
  // "Ahora" es el momento en que se cargaron los datos: así el dibujo no depende del reloj en cada render.
  const ahora = semana.dataUpdatedAt
  const hoy = fechaChile(new Date(ahora))

  return (
    <>
      <div ref={contenedor} className="overflow-x-auto">
        <table className="w-full min-w-[720px] table-fixed border-separate border-spacing-1 text-sm">
          <thead>
            <tr>
              <th className={`w-16 ${CLASE_HORA}`} />
              {dias.map((d) => (
                <th
                  key={d.fecha}
                  data-hoy={d.fecha === hoy || undefined}
                  className={`relative rounded-lg px-1 py-2 font-medium capitalize ${d.fecha === hoy ? 'bg-teal-700 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  {diaCorto(d.fecha)}
                  {d.fecha === hoy && <span className="sr-only"> (hoy)</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {horas.map((hora) => (
              <tr key={hora}>
                <th className={`pr-2 text-right font-medium tabular-nums text-slate-500 ${CLASE_HORA}`}>{hora}</th>
                {dias.map((d) => {
                  const bloque = d.bloques.find((b) => horaChile(b.inicio) === hora)
                  if (!bloque) return <td key={d.fecha} className="rounded-lg bg-slate-100/60 text-center text-slate-400 dark:bg-slate-800/40">Cerrado</td>
                  const reserva = d.reservas.find((r) => seTraslapan(r, bloque))
                  const pasado = new Date(bloque.inicio).getTime() <= ahora
                  if (!reserva && pasado) return <td key={d.fecha} className="rounded-lg text-center text-slate-400">—</td>
                  const tipo = reserva ? clase(reserva) : 'libre'
                  // Una solicitud cuya hora pasó sin respuesta ya no está "por responder".
                  const palabra = tipo === 'pendiente' && pasado ? 'Sin respuesta' : PALABRA[tipo]
                  return (
                    <td key={d.fecha}>
                      <button
                        onClick={() => setAbierto({ bloque, reserva })}
                        className={`h-14 w-full rounded-lg border px-1.5 text-left leading-tight transition ${ESTILO_CELDA[tipo]} ${pasado ? 'opacity-60' : ''}`}
                      >
                        <span className="block text-xs font-semibold">{palabra}</span>
                        {reserva && <span className="block truncate text-xs">{titular(reserva)}</span>}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {abierto && <DetalleBloque cancha={cancha} bloque={abierto.bloque} reserva={abierto.reserva} onCerrar={() => setAbierto(null)} />}
    </>
  )
}

// ---------------------------------------------------------------- horas fijas

/** Horas de inicio de los bloques de un día de la semana, según el horario del recinto. */
function horasDelDia(recinto: Recinto, cancha: Cancha, dia: number): string[] {
  const h = recinto.horarios_atencion.find((x) => x.dia_semana === dia)
  if (!h) return []
  const minutos = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
  const horas = []
  for (let m = minutos(h.abre); m + cancha.duracion_bloque_min <= minutos(h.cierra); m += cancha.duracion_bloque_min) {
    horas.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
  }
  return horas
}

function HorasFijas({ recinto, cancha }: { recinto: Recinto; cancha: Cancha }) {
  const fijas = useHorasFijas(cancha.id)
  const crear = useCrearHoraFija()
  const terminar = useTerminarHoraFija()
  const [dia, setDia] = useState(() => diaSemana(fechaChile()))
  const [error, setError] = useState<string | null>(null)
  const hoy = fechaChile()
  const horas = horasDelDia(recinto, cancha, dia)

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formulario = e.currentTarget
    const datos = new FormData(formulario)
    const nombre = String(datos.get('titular') ?? '').trim()
    const desde = String(datos.get('desde'))
    const hasta = String(datos.get('hasta'))
    if (!nombre) return setError('Escribe el nombre del equipo o la persona.')
    if (!datos.get('hora')) return setError('Ese día el recinto está cerrado.')
    if (hasta < desde) return setError('La fecha de término debe ser posterior a la de inicio.')
    setError(null)
    crear.mutate(
      { canchaId: cancha.id, titular: nombre, diaSemana: dia, hora: String(datos.get('hora')), desde, hasta },
      { onSuccess: () => formulario.reset(), onError: (err) => setError(mensajeBase(err)) },
    )
  }

  return (
    <Seccion titulo="Horas fijas" descripcion={`Un equipo o persona con la misma hora todas las semanas en ${cancha.nombre}. Se crea una reserva confirmada por cada semana.`}>
      {(fijas.data ?? []).length > 0 && (
        <ul className="mb-5 divide-y divide-slate-100 dark:divide-slate-800">
          {fijas.data!.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-48 flex-1">
                <div className="font-medium">{f.titular}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">
                  {DIAS_SEMANA[f.dia_semana]} a las {horaCorta(f.hora_inicio)} · del {diaCorto(f.vigente_desde)} al {diaCorto(f.vigente_hasta)}
                </div>
              </div>
              {/* Terminar libera todas las fechas futuras del equipo: se confirma antes. */}
              <BotonConfirmar
                pregunta="¿Terminar? Se liberan todas sus fechas futuras."
                confirmar="Sí, terminar"
                disabled={terminar.isPending}
                cargando={terminar.isPending}
                onConfirmar={() => terminar.mutate(f.id, { onError: (err) => setError(mensajeBase(err)) })}
              >
                Terminar
              </BotonConfirmar>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={enviar} className="grid items-end gap-4 md:grid-cols-5" noValidate>
        <div className="md:col-span-2">
          <Campo
            etiqueta="Equipo o persona"
            name="titular"
            placeholder="Busca un club de Valparaíso o escribe un nombre"
            list="clubes-valparaiso"
            autoComplete="off"
          />
          {/* Nómina de organizaciones deportivas del IND (datos/importar_organizaciones.py). */}
          <datalist id="clubes-valparaiso">
            {CLUBES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <Selector etiqueta="Día" name="dia" value={dia} onChange={(e) => setDia(Number(e.target.value))}>
          {ORDEN_DIAS.map((d) => (
            <option key={d} value={d}>
              {DIAS_SEMANA[d]}
            </option>
          ))}
        </Selector>
        <Selector etiqueta="Hora" name="hora" disabled={horas.length === 0}>
          {horas.length === 0 && <option value="">Cerrado</option>}
          {horas.map((h) => (
            <option key={h}>{h}</option>
          ))}
        </Selector>
        <div className="hidden md:block" />
        <Campo etiqueta="Desde" name="desde" type="date" defaultValue={hoy} min={hoy} />
        <Campo etiqueta="Hasta" name="hasta" type="date" defaultValue={sumarDias(hoy, 90)} min={hoy} max={sumarDias(hoy, 365)} />
        <Boton type="submit" cargando={crear.isPending}>
          Crear hora fija
        </Boton>
      </form>
      {error && <div className="mt-4"><Aviso tono="error">{error}</Aviso></div>}
    </Seccion>
  )
}

// ---------------------------------------------------------------- página

export default function Calendario() {
  const id = Number(useParams().id)
  const recinto = useRecinto(id)
  const [canchaId, setCanchaId] = useState<number | null>(null)
  const [lunes, setLunes] = useState(() => lunesDe(fechaChile()))
  useCalendarioEnVivo()
  // Desde el aviso del inicio se llega con #solicitudes: baja directo a esa sección.
  const { hash } = useLocation()
  const cargado = recinto.isSuccess
  useEffect(() => {
    if (cargado && hash === '#solicitudes') document.getElementById('solicitudes')?.scrollIntoView({ behavior: 'smooth' })
  }, [cargado, hash])

  if (recinto.isPending) return <Cargando />
  if (recinto.isError) return <Aviso tono="error">No pudimos cargar el recinto. Revisa tu conexión.</Aviso>
  if (!recinto.data) return <Aviso>No encontramos ese recinto, o no tienes permiso para verlo.</Aviso>

  const r = recinto.data
  const canchas = r.canchas.filter((c) => c.activa)
  const cancha = canchas.find((c) => c.id === canchaId) ?? canchas[0]
  const claseNav = 'inline-flex h-11 min-w-11 justify-center items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'

  return (
    <div className="space-y-6">
      <div>
        <Link to="/" className="text-sm text-teal-700 hover:underline dark:text-teal-400">
          ← Volver
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">{r.nombre}</h1>
          <Link to={`/recintos/${r.id}`} className="font-medium text-teal-700 hover:underline dark:text-teal-400">
            Configurar recinto
          </Link>
        </div>
      </div>

      {r.estado !== 'activo' && <Aviso>Este recinto todavía no está activo: los jugadores no pueden reservar en él.</Aviso>}

      <Pendientes recintoId={r.id} />

      {!cancha ? (
        <Aviso>Este recinto no tiene canchas disponibles. Agrégalas en la configuración.</Aviso>
      ) : (
        <>
          <Seccion titulo="Calendario semanal">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Cancha">
                {canchas.map((c) => (
                  <button
                    key={c.id}
                    role="tab"
                    aria-selected={c.id === cancha.id}
                    onClick={() => setCanchaId(c.id)}
                    className={`h-11 rounded-lg px-4 text-sm font-medium ${
                      c.id === cancha.id ? 'bg-teal-700 text-white' : 'border border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
                    }`}
                  >
                    {c.nombre}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button className={claseNav} onClick={() => setLunes(sumarDias(lunes, -7))} aria-label="Semana anterior">
                  ←
                </button>
                <button className={claseNav} onClick={() => setLunes(lunesDe(fechaChile()))}>
                  Esta semana
                </button>
                <button className={claseNav} onClick={() => setLunes(sumarDias(lunes, 7))} aria-label="Semana siguiente">
                  →
                </button>
              </div>
            </div>
            <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
              Semana del {diaLargo(lunes)} al {diaLargo(sumarDias(lunes, 6))}. Toca un bloque para ver sus opciones.
            </p>
            <ResumenSemana cancha={cancha} lunes={lunes} />
            <Grilla key={`${cancha.id}-${lunes}`} cancha={cancha} lunes={lunes} />
          </Seccion>
          <HorasFijas key={cancha.id} recinto={r} cancha={cancha} />
        </>
      )}
    </div>
  )
}

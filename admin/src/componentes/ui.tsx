import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

export function Logo({ grande = false }: { grande?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${grande ? 'text-2xl' : 'text-lg'}`}>
      <img src="/favicon.svg" alt="" className={grande ? 'h-9 w-9' : 'h-7 w-7'} />
      ValpoCanchas
    </span>
  )
}

interface CampoProps extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string
  ayuda?: string
}

export function Campo({ etiqueta, ayuda, id, ...props }: CampoProps) {
  const idCampo = id ?? props.name
  return (
    <label htmlFor={idCampo} className="block">
      <span className="mb-1 block text-sm font-medium">{etiqueta}</span>
      <input
        id={idCampo}
        className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/30 dark:border-slate-700 dark:bg-slate-900"
        {...props}
      />
      {ayuda && <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{ayuda}</span>}
    </label>
  )
}

const CLASE_CONTROL =
  'w-full rounded-lg border border-slate-300 bg-white px-3 text-base outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/30 dark:border-slate-700 dark:bg-slate-900'

interface SelectorProps extends SelectHTMLAttributes<HTMLSelectElement> {
  etiqueta: string
}

export function Selector({ etiqueta, id, children, ...props }: SelectorProps) {
  const idCampo = id ?? props.name
  return (
    <label htmlFor={idCampo} className="block">
      <span className="mb-1 block text-sm font-medium">{etiqueta}</span>
      <select id={idCampo} className={`h-11 ${CLASE_CONTROL}`} {...props}>
        {children}
      </select>
    </label>
  )
}

interface AreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  etiqueta: string
}

export function Area({ etiqueta, id, ...props }: AreaProps) {
  const idCampo = id ?? props.name
  return (
    <label htmlFor={idCampo} className="block">
      <span className="mb-1 block text-sm font-medium">{etiqueta}</span>
      <textarea id={idCampo} rows={3} className={`py-2 ${CLASE_CONTROL}`} {...props} />
    </label>
  )
}

/** Tarjeta con título para agrupar una parte de la configuración. */
export function Seccion({ titulo, descripcion, children }: { titulo: string; descripcion?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {descripcion && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{descripcion}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  cargando?: boolean
  variante?: 'primario' | 'secundario' | 'peligro'
}

export function Boton({ cargando, variante = 'primario', children, disabled, className = '', ...props }: BotonProps) {
  const estilos = {
    primario: 'bg-teal-700 text-white hover:bg-teal-800 disabled:bg-teal-700/60',
    secundario:
      'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
    peligro:
      'border border-red-300 bg-white text-red-700 hover:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-950/40',
  }[variante]
  return (
    <button
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 font-medium transition active:scale-[0.97] disabled:scale-100 disabled:cursor-not-allowed ${estilos} ${className}`}
      disabled={disabled || cargando}
      {...props}
    >
      {cargando && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {children}
    </button>
  )
}

/**
 * Acción que afecta a otra persona y no se deshace (rechazar, anular, terminar una hora fija).
 * El primer clic pregunta; recién el segundo actúa. Un clic equivocado no rechaza a nadie.
 */
export function BotonConfirmar({
  children,
  pregunta,
  confirmar,
  onConfirmar,
  cargando,
  disabled,
}: {
  children: ReactNode
  pregunta: string
  confirmar: string
  onConfirmar: () => void
  cargando?: boolean
  disabled?: boolean
}) {
  const [preguntando, setPreguntando] = useState(false)
  if (!preguntando) {
    return (
      <Boton type="button" variante="peligro" disabled={disabled} onClick={() => setPreguntando(true)}>
        {children}
      </Boton>
    )
  }
  return (
    <span role="group" aria-label={pregunta} className="inline-flex animate-aparecer flex-wrap items-center gap-2">
      <span className="text-sm font-medium">{pregunta}</span>
      <Boton type="button" variante="peligro" cargando={cargando} disabled={disabled} onClick={onConfirmar}>
        {confirmar}
      </Boton>
      {/* El foco queda en "No": dos Enter seguidos no confirman por error. */}
      <Boton type="button" variante="secundario" autoFocus disabled={cargando} onClick={() => setPreguntando(false)}>
        No
      </Boton>
    </span>
  )
}

const TONOS = {
  error: 'border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200',
  exito: 'border-teal-300 bg-teal-50 text-teal-900 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-100',
  info: 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
}

export function Aviso({ tono = 'info', children }: { tono?: keyof typeof TONOS; children: ReactNode }) {
  return (
    <div role={tono === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2 text-sm ${tono === 'error' ? 'animate-sacudir' : ''} ${TONOS[tono]}`}>
      {children}
    </div>
  )
}

/** Marco común de las pantallas de acceso (ingresar, registro, recuperar). */
export function MarcoAcceso({ titulo, children, pie }: { titulo: string; children: ReactNode; pie?: ReactNode }) {
  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Logo grande />
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Panel de recintos · Valparaíso</p>
        </div>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h1 className="mb-5 text-xl font-semibold">{titulo}</h1>
          {children}
        </section>
        {pie && <div className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">{pie}</div>}
      </div>
    </main>
  )
}

/** Silueta de lo que está por cargar: ocupa su lugar para que la página no salte. */
export function Silueta({ que, className, cantidad = 1 }: { que: string; className: string; cantidad?: number }) {
  return (
    <div role="status" aria-label={`Cargando ${que}`} className="space-y-3">
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className={`animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800 ${className}`} />
      ))}
    </div>
  )
}

/** Teléfono que se puede tocar para llamar desde el celular. */
export function Telefono({ numero }: { numero: string }) {
  return (
    <a href={`tel:${numero.replace(/[^\d+]/g, '')}`} className="font-medium text-teal-700 hover:underline dark:text-teal-400">
      {numero}
    </a>
  )
}

export function Cargando() {
  return (
    <div className="flex min-h-svh items-center justify-center" role="status" aria-label="Cargando">
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-teal-700 border-t-transparent" />
    </div>
  )
}

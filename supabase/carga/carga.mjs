// Mide cuántas consultas por segundo aguanta la API, con las mismas consultas que hacen la app y el panel.
// Uso: node carga.mjs <puerto> <recintos> <activos> <jugadores> <caso> <simultáneas> <segundos>
// Solo apunta a localhost: nunca se mide contra Supabase.
import crypto from 'node:crypto'
import http from 'node:http'

const [puerto, nrec, nact, njug] = process.argv.slice(2, 6).map(Number)
const caso = process.argv[6]
const [simultaneas, segundos] = process.argv.slice(7, 9).map(Number)
const SECRETO = 'secreto-de-prueba-de-al-menos-32-caracteres' // el de medir.sh

const azar = (n) => 1 + Math.floor(Math.random() * n)
const id = (n) => crypto.createHash('md5').update(`u${n}`).digest('hex').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5')
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
function token(n) {
  const cuerpo = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ role: 'authenticated', sub: id(n), exp: 2e9 })}`
  return `${cuerpo}.${crypto.createHmac('sha256', SECRETO).update(cuerpo).digest('base64url')}`
}
const dia = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(Date.now() + d * 864e5)
// La semilla numera primero la cancha 1 de cada recinto y después la 2. Los activos son los primeros.
const cancha = () => azar(nact) + (Math.random() < 0.5 ? 0 : nrec)

const RESERVA = 'id,cancha_id,tipo,estado,inicio,fin,nota,horario_fijo_id,jugador:perfiles!jugador_id(nombre_completo,telefono)'
const rpc = (nombre, datos, usuario) => ({ ruta: `/rpc/${nombre}`, datos, usuario })

const casos = {
  mapa: () => ({
    ruta: `/recintos?select=id,nombre,direccion,sector,latitud,longitud,estado,telefono_contacto,email_contacto,sitio_web,descripcion,imagen_url,fuente,tipo_administracion,institucion_administradora,estado_conservacion,horas_min_cancelacion,canchas(id,nombre,tipo,superficie,techada,iluminacion,precio_hora,activa)&latitud=not.is.null&estado=neq.oculto&order=nombre,id&limit=1000&offset=${1000 * (azar(Math.ceil(nrec / 1000)) - 1)}`,
  }),
  horarios: () => rpc('disponibilidad', { p_cancha: cancha(), p_fecha: dia(azar(13)) }),
  mis_reservas: () => {
    const u = azar(njug)
    return {
      ruta: `/reservas?select=id,inicio,fin,estado,tipo,cancha:canchas(id,nombre,precio_hora,recinto:recintos(id,nombre,direccion,telefono_contacto,horas_min_cancelacion,latitud,longitud))&jugador_id=eq.${id(u)}&order=inicio.desc&limit=60`,
      usuario: u,
    }
  },
  reservar: () => rpc('solicitar_reserva', { p_cancha: cancha(), p_inicio: `${dia(azar(13))}T${String(9 + azar(13)).padStart(2, '0')}:00:00-03:00` }, azar(njug)),
  solicitudes: () => ({
    ruta: `/reservas?select=${RESERVA},cancha:canchas!inner(id,nombre,recinto_id)&estado=eq.pendiente&inicio=gt.${new Date().toISOString()}&order=inicio,id`,
    usuario: njug + azar(nact),
  }),
  calendario: () => {
    const a = azar(nact)
    return {
      ruta: `/reservas?select=${RESERVA}&cancha_id=eq.${a}&estado=in.(pendiente,confirmada)&inicio=gte.${dia(0)}T00:00:00Z&inicio=lt.${dia(9)}T00:00:00Z`,
      usuario: njug + a,
    }
  },
}
// Proporción supuesta de un uso normal: casi todo es mirar horarios.
casos.mezcla = () => {
  const x = Math.random()
  const cual = x < 0.12 ? 'mapa' : x < 0.72 ? 'horarios' : x < 0.84 ? 'mis_reservas' : x < 0.9 ? 'reservar' : x < 0.95 ? 'calendario' : 'solicitudes'
  return casos[cual]()
}

const agent = new http.Agent({ keepAlive: true, maxSockets: simultaneas })
const tiempos = []
const codigos = {}
const pedir = ({ ruta, datos, usuario }) =>
  new Promise((listo) => {
    const inicio = performance.now()
    const anotar = (codigo) => {
      tiempos.push(performance.now() - inicio)
      codigos[codigo] = (codigos[codigo] ?? 0) + 1
      listo()
    }
    const headers = {
      ...(usuario && { authorization: `Bearer ${token(usuario)}` }),
      ...(datos && { 'content-type': 'application/json' }),
    }
    http
      .request({ host: 'localhost', port: puerto, agent, path: encodeURI(ruta), method: datos ? 'POST' : 'GET', headers }, (res) => {
        res.resume()
        res.on('end', () => anotar(res.statusCode))
      })
      .on('error', () => anotar('sin respuesta'))
      .end(datos && JSON.stringify(datos))
  })

const partida = Date.now()
await Promise.all(
  Array.from({ length: simultaneas }, async () => {
    while (Date.now() < partida + segundos * 1000) await pedir(casos[caso]())
  }),
)
const total = (Date.now() - partida) / 1000
tiempos.sort((a, b) => a - b)
const p = (x) => `${Math.round(tiempos[Math.floor(tiempos.length * x)])} ms`
// 400 en "reservar" es lo esperado: la hora ya estaba tomada o la persona ya tiene 3 reservas.
console.log(`${caso.padEnd(13)}${(tiempos.length / total).toFixed(0).padStart(6)}/s  mediana ${p(0.5)}  p95 ${p(0.95)}  ${JSON.stringify(codigos)}`)
process.exit()

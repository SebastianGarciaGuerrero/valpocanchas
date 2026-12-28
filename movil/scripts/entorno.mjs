// Ejecuta un comando con las variables de un entorno (pruebas o produccion).
// Las variables viven en un solo lugar: el "env" de cada perfil de eas.json. Son las mismas que usa
// EAS al generar el APK, así la app en vivo, la actualización y el APK apuntan siempre a la misma base.
// Las variables del proceso tienen prioridad sobre .env y .env.local.
//
//   node scripts/entorno.mjs pruebas npx expo start
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'

const PERFILES = { pruebas: 'pruebas', produccion: 'production' }
const [entorno, ...comando] = process.argv.slice(2)
const perfil = PERFILES[entorno]

if (!perfil || comando.length === 0) {
  console.error('Uso: node scripts/entorno.mjs <pruebas|produccion> <comando>')
  process.exit(1)
}

const eas = JSON.parse(readFileSync(new URL('../eas.json', import.meta.url), 'utf8'))
const env = { ...process.env, ...eas.build[perfil].env }
console.log(`Entorno: ${entorno} (${env.EXPO_PUBLIC_SUPABASE_URL})`)

// En Windows, npx es un .cmd y solo se ejecuta a través de la consola.
const enWindows = process.platform === 'win32'
const hijo = enWindows
  ? spawn(comando.map((c) => (/\s/.test(c) ? `"${c}"` : c)).join(' '), { stdio: 'inherit', env, shell: true })
  : spawn(comando[0], comando.slice(1), { stdio: 'inherit', env })
hijo.on('error', (e) => {
  console.error(e.message)
  process.exit(1)
})
hijo.on('exit', (codigo) => process.exit(codigo ?? 1))

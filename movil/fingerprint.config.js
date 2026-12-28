// Qué cuenta como "cambio nativo" (la revisión de los PR compara esta huella, ver .github/workflows/revisar.yml).
// Quedan fuera los scripts de npm y los números de versión: no cambian lo que lleva el APK por dentro.
/** @type {import('@expo/fingerprint').Config} */
module.exports = {
  sourceSkips: ['PackageJsonScriptsAll', 'ExpoConfigVersions', 'GitIgnore', 'EasJson'],
}

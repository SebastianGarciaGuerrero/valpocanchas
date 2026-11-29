// Extiende app.json con lo que depende del entorno.
// La clave de Google Maps NO va en el repo: se guarda en Expo (eas env:set) y llega aquí al
// generar el APK. En Expo Go no hace falta: el mapa usa la clave de Expo Go.
// Sin la clave, el mapa de Google se cierra al abrir la app en Android (la primera pantalla es el
// mapa). En los servidores de EAS (EAS_BUILD=true) el build se detiene antes de entregar un APK roto.
if (process.env.EAS_BUILD === 'true' && !process.env.GOOGLE_MAPS_API_KEY) {
  throw new Error(
    'Falta GOOGLE_MAPS_API_KEY en el entorno de EAS de este perfil. Guárdala con: ' +
      'npx eas-cli@latest env:set --name GOOGLE_MAPS_API_KEY --value <clave> --environment <preview|production> --visibility sensitive',
  )
}

export default ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    [
      'expo-location',
      { locationWhenInUsePermission: 'ValpoCanchas usa tu ubicación para mostrarte las canchas más cercanas.' },
    ],
    ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY }],
  ],
})

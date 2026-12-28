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

// La app de pruebas es otra app para Android (otro nombre y otro paquete): se instala al lado de la real
// y usa la base de pruebas. El entorno llega del perfil de eas.json (ver scripts/entorno.mjs).
const esPruebas = process.env.EXPO_PUBLIC_ENTORNO === 'pruebas'

export default ({ config }) => ({
  ...config,
  name: esPruebas ? 'ValpoCanchas Pruebas' : config.name,
  scheme: esPruebas ? 'valpocanchas-pruebas' : config.scheme,
  android: { ...config.android, package: esPruebas ? 'cl.valpocanchas.app.pruebas' : config.android.package },
  updates: {
    ...config.updates,
    // Pruebas: espera hasta 10 s la última actualización, para verla apenas se abre la app.
    // Producción: abre de inmediato (RNF-01) y la actualización queda lista para la próxima vez.
    fallbackToCacheTimeout: esPruebas ? 10_000 : 0,
  },
  plugins: [
    ...(config.plugins ?? []),
    [
      'expo-location',
      { locationWhenInUsePermission: 'ValpoCanchas usa tu ubicación para mostrarte las canchas más cercanas.' },
    ],
    ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY }],
    // Expo SDK 58 activa R8 en los builds de producción. R8 borra el constructor de
    // androidx.work.impl.WorkDatabase_Impl (WorkManager 2.9.1, que trae react-native-maps) y la app
    // se cierra al abrir. Sin R8 la app queda igual que en Expo Go; las reglas protegen ese constructor
    // si algún día se vuelve a activar R8.
    // https://github.com/react-native-maps/react-native-maps/issues/6044
    [
      'expo-build-properties',
      {
        android: {
          enableMinifyInReleaseBuilds: false,
          enableShrinkResourcesInReleaseBuilds: false,
          extraProguardRules: [
            '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
            '-keep class * extends androidx.work.InputMerger { <init>(); }',
          ].join('\n'),
        },
      },
    ],
  ],
})

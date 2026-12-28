# Entornos: probar en vivo y pasar a producción

Cómo ver un cambio en el teléfono sin generar un APK, y cómo pasarlo a producción.
Redacción con reglas ASD-STE100 en español (ver `docs/PROCESOS.md`, sección 1).

## 1. Los dos entornos

| | Pruebas | Producción |
|---|---|---|
| Rama de GitHub | `main` | `produccion` |
| App en el teléfono | "ValpoCanchas Pruebas" | "ValpoCanchas" |
| Base de Supabase | `valpocanchas` (Oregón) | `valpocanchas-prod` (São Paulo) |
| Panel | Vistas previas de Vercel (franja amarilla) | La URL pública de Vercel |
| Cuándo cambia | Al unir un PR a `main` | Al unir el PR de `main` a `produccion` |

Las dos apps se instalan juntas en el mismo teléfono. La de pruebas muestra en el título la fecha y la hora de la versión que tienes abierta, por ejemplo "Pruebas 27/12 21:03".

## 2. Preparación (una sola vez)

Haz los pasos en orden.

### 2.1 Base de pruebas

1. Abre https://supabase.com/dashboard.
2. Abre el proyecto `valpocanchas`. Si está pausado, toca "Restore project" y espera el estado "Healthy".

### 2.2 Secretos de GitHub

1. Crea un token en https://supabase.com/dashboard/account/tokens. Cópialo.
2. Crea un token en https://expo.dev/settings/access-tokens. Cópialo.
3. Abre https://github.com/SebastianGarciaGuerrero/valpocanchas/settings/secrets/actions.
4. Toca "New repository secret". Escribe el nombre `SUPABASE_ACCESS_TOKEN` y pega el token de Supabase.
5. Toca "New repository secret". Escribe el nombre `EXPO_TOKEN` y pega el token de Expo.

ADVERTENCIA: El repo es público. Pega los tokens solo en esa pantalla. No los pongas en un archivo, en un PR ni en un chat.

### 2.3 Los dos APK

Las apps instaladas hoy no saben actualizarse solas. Instala estos dos APK y no repitas el proceso hasta que cambie la parte nativa (sección 4).

1. En tu PC, abre PowerShell en la carpeta `movil` y ejecuta:

```bash
git pull
npm install
npm run apk:pruebas
```

2. Si EAS pregunta si genera un "Keystore" nuevo, responde que sí. Pasa solo la primera vez: la app de pruebas es una app distinta.
3. Si la clave de Google Maps está restringida, agrega el paquete `cl.valpocanchas.app.pruebas` con su huella SHA-1 (`docs/PRODUCCION.md`, "Restringir la clave de Google Maps"). Sin esto, el mapa de la app de pruebas sale gris.
4. Ejecuta `npm run apk:produccion`.
5. Instala los dos APK en el teléfono.

### 2.4 Rama de producción y Vercel

1. En GitHub, abre https://github.com/SebastianGarciaGuerrero/valpocanchas/branches.
2. Toca "New branch". Escribe `produccion` y elige `main` como origen.
3. Abre "Actions". Espera que "Publicar" termine en verde. Esta primera publicación aplica en la base real las migraciones que faltan.
4. En Vercel, abre el proyecto y después "Settings", "Environments", "Production".
5. En "Branch Tracking", cambia `main` por `produccion`. Toca "Save".

PRECAUCIÓN: Hasta que hagas el paso 5, todo lo que se une a `main` sigue saliendo en el panel público.

## 3. El trabajo de cada día

### Ver un cambio al instante, mientras se escribe

1. Instala Expo Go en el teléfono desde https://expo.dev/go. Elige la versión para SDK 58.
2. En tu PC, ejecuta `npm start` en la carpeta `movil`.
3. Escanea el código QR con Expo Go. El teléfono y el PC tienen que estar en la misma red wifi.

Cada vez que guardas un archivo, la app cambia en el teléfono en uno o dos segundos. Usa la base de pruebas.

Si no están en la misma red, ejecuta `npm start -- --tunnel`.

### Ver un cambio sin el PC

1. Une el PR a `main`.
2. Espera que "Publicar" termine en GitHub (unos minutos).
3. Cierra "ValpoCanchas Pruebas" y ábrela de nuevo. Comprueba la hora en el título.

### Pasar a producción

1. Prueba en "ValpoCanchas Pruebas" y en la vista previa del panel.
2. Abre https://github.com/SebastianGarciaGuerrero/valpocanchas/compare/produccion...main?expand=1.
3. Toca "Create pull request". Revisa la lista de cambios.
4. Cuando las revisiones estén verdes, toca "Merge pull request".

GitHub vuelve a revisar todo, aplica las migraciones que faltan en la base real y publica la app. Vercel publica el panel. Los usuarios reciben la app nueva la segunda vez que la abren: la primera la descarga, la segunda la muestra.

### Volver atrás

- **App:** en la carpeta `movil`, ejecuta `npx eas-cli@latest update:rollback` y elige la última actualización de `production`.
- **Panel:** en Vercel, abre "Deployments", elige el anterior y toca "Instant Rollback".
- **Base:** no se vuelve atrás. Se corrige con una migración nueva.

## 4. Cuándo sí hace falta un APK nuevo

Una actualización lleva pantallas, textos, colores y lógica. No lleva la parte nativa: una librería con código Android, un permiso, el ícono o una versión nueva de Expo.

Cuando un PR cambia la parte nativa, la revisión `nativo` obliga a subir `version` en `movil/app.json`. Entonces:

1. Une el PR a `main`.
2. Ejecuta `npm run apk:pruebas`. Instala y prueba.
3. Pasa a producción (sección 3) y ejecuta `npm run apk:produccion`.

Los teléfonos con el APK anterior siguen funcionando con su última versión. No reciben actualizaciones nuevas hasta instalar el APK nuevo.

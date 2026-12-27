# Producción: base, panel web y APK

NOTA: Este documento arma producción desde cero. Para el trabajo de cada día (probar en vivo, pasar de pruebas a producción, generar un APK), usa `docs/ENTORNOS.md`.

Procedimiento para dejar ValpoCanchas en producción antes de las pruebas del lunes 30 de noviembre.
Redacción con reglas ASD-STE100 en español (ver `docs/PROCESOS.md`, sección 1).

Tiempo total: 2 a 3 horas. Haz las secciones en orden.

| Sección | Qué haces | Cuándo |
|---|---|---|
| 0 | Restaurar el proyecto actual | Sábado 28 |
| A | Crear la base de producción | Sábado 28 |
| B | Configurar el inicio de sesión y los correos | Sábado 28 |
| C | Apuntar el panel y la app a producción y publicar el panel | Sábado 28 |
| D | Generar el APK | Domingo 29 (prueba) y jueves 3 (final) |
| E | Crear la cuenta de administración general | Sábado 28 |
| F | Activar la tarea que mantiene la base activa | Sábado 28 |

ADVERTENCIA: No pongas en el repo la contraseña de la base, la clave `sb_secret_...` ni la clave `service_role`. Solo la URL y la clave `sb_publishable_...` van en el repo.

## 0. Restaurar el proyecto actual

El 28 de noviembre el proyecto `valpocanchas` (Oregón) no respondió. Supabase pausa un proyecto gratis después de 7 días sin uso.

1. Abre https://supabase.com/dashboard.
2. Abre el proyecto `valpocanchas`.
3. Si ves el aviso "Project paused", toca "Restore project".
4. Espera hasta que el estado sea "Healthy" (2 a 5 minutos).

NOTA: Este proyecto queda para desarrollo. Las pruebas reales y la demo usan el proyecto de producción.

## A. Crear la base de producción

1. En el dashboard, toca "New project".
2. Elige tu organización.
3. Escribe el nombre `valpocanchas-prod`.
4. Genera una contraseña de base. Guárdala en tu gestor de contraseñas.
5. Elige la región "South America (São Paulo)".
6. Toca "Create new project".
7. Espera hasta que el estado sea "Healthy".
8. En tu PC, abre una terminal en la raíz del repo.
9. Ejecuta este comando:

```bash
python supabase/armar_base.py
```

10. Abre el archivo `supabase/base_completa.sql`. Copia todo el contenido.
11. En el proyecto nuevo, abre "SQL Editor" y toca "New query".
12. Pega el contenido y toca "Run".
13. Si Supabase avisa que la consulta tiene operaciones destructivas, toca "Run this query". El aviso aparece por los `revoke` de permisos.
14. Revisa el resultado. Debe decir "Base lista: 51 recintos y 62 canchas" (o más, si cargaste la planilla).

PRECAUCIÓN: Ejecuta `base_completa.sql` una sola vez y solo en un proyecto vacío. Una segunda ejecución falla porque los tipos y las tablas ya existen.

Verifica la base:

1. Abre "Database" y después "Publications".
2. Abre `supabase_realtime`. Comprueba que incluye `ocupacion` y `reservas`.
3. Abre "Storage". Comprueba que existe el bucket `recintos` y que es público.
4. Abre "Advisors" y después "Security Advisor". Las advertencias esperadas son las funciones RPC que la app y el panel llaman a propósito (ver `docs/PLAN.md`, decisiones). Cada una valida por dentro quién la llama.

Opción sin copiar y pegar: crea un token personal en https://supabase.com/dashboard/account/tokens y ejecuta:

```bash
SUPABASE_ACCESS_TOKEN=<tu token> python supabase/armar_base.py --aplicar <ref del proyecto>
```

En PowerShell (Windows), define antes la variable:

```bash
$env:SUPABASE_ACCESS_TOKEN = "<tu token>"
```

```bash
python supabase/armar_base.py --aplicar <ref del proyecto>
```

El script no aplica nada si el proyecto ya tiene tablas.

## B. Configurar el inicio de sesión y los correos

El correo gratis de Supabase envía solo 2 correos por hora y solo a cuentas del equipo. Para la prueba con 10 jugadores, configura un SMTP propio. Esta guía usa Brevo (300 correos gratis al día).

### B1. Cuenta de Brevo

1. Crea una cuenta en https://www.brevo.com.
2. Abre "Senders, Domains & Dedicated IPs" y agrega tu correo como remitente.
3. Confirma el remitente con el enlace que Brevo te envía.
4. Abre "SMTP & API" y toca "Generate a new SMTP key". Copia la clave.

ADVERTENCIA: La clave SMTP es un secreto. Pégala solo en Supabase. No la pongas en el repo.

### B2. SMTP en Supabase

1. En el proyecto de producción, abre "Authentication", después "Emails" y después "SMTP Settings".
2. Activa "Enable custom SMTP".
3. Escribe estos valores:

| Campo | Valor |
|---|---|
| Sender email | El correo que confirmaste en Brevo |
| Sender name | `ValpoCanchas` |
| Host | `smtp-relay.brevo.com` |
| Port | `587` |
| Username | El usuario SMTP que muestra Brevo |
| Password | La clave SMTP de Brevo |

4. Toca "Save".

### B3. Correos en español

1. Abre "Authentication", después "Emails" y después "Templates".
2. Abre "Confirm signup".
3. Escribe el asunto `Confirma tu cuenta de ValpoCanchas`.
4. Pega el contenido de `supabase/plantillas/confirmar_registro.html`.
5. Toca "Save".
6. Abre "Reset password".
7. Escribe el asunto `Crea una contraseña nueva en ValpoCanchas`.
8. Pega el contenido de `supabase/plantillas/recuperar_clave.html`.
9. Toca "Save".

### B4. Confirmación de correo

1. Abre "Authentication", después "Sign In / Providers" y después "Email".
2. Si el SMTP funciona, activa "Confirm email". Si no funciona, déjalo apagado.
3. Toca "Save".

NOTA: Con "Confirm email" apagado, una persona entra apenas se registra. Para el piloto es más simple. Recuperar la contraseña necesita el SMTP en los dos casos.

## C. Apuntar el panel y la app a producción

### C1. Valores públicos

1. En el proyecto de producción, abre "Project Settings" y después "API Keys".
2. Copia la "Project URL" y la clave "Publishable key" (`sb_publishable_...`).
3. Abre `admin/.env`. Cambia `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Abre `movil/.env`. Cambia `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Cambia los mismos valores en el perfil `production` de `movil/eas.json`: de ahí los toman el APK y las actualizaciones.
6. Haz commit y push.

NOTA: En tu PC, `npm run dev` (panel) y `npm start` (app) usan la base de pruebas. No necesitas archivos `.env.local`.

### C2. Publicar el panel en Vercel

1. Abre https://vercel.com/new.
2. Importa el repositorio `valpocanchas` desde GitHub.
3. En "Root Directory", elige `admin`.
4. Comprueba que "Framework Preset" dice "Vite".
5. Toca "Deploy".
6. Espera el resultado. Copia la URL, por ejemplo `https://valpocanchas.vercel.app`.
7. Abre la URL. Comprueba que aparece la pantalla de ingreso.

NOTA: No hace falta poner variables en Vercel. Vite lee `admin/.env` al construir el sitio real y `admin/.env.pruebas` en las vistas previas. `admin/vercel.json` envía todas las rutas a `index.html`.

### C3. URL del panel en Supabase

1. En el proyecto de producción, abre "Authentication" y después "URL Configuration".
2. En "Site URL", escribe la URL de Vercel.
3. En "Redirect URLs", agrega `https://<tu-url-de-vercel>/**`.
4. En "Redirect URLs", agrega `http://localhost:5173/**`.
5. Toca "Save".

El enlace de "recuperar contraseña" de la app abre el panel en la Site URL. Ahí la persona crea la contraseña nueva.

## D. Generar el APK

Haz los pasos 1 a 3 una vez. Ejecuta los comandos desde la carpeta `movil/`.

1. Ingresa a Expo:

```bash
npx eas-cli@latest login
```

2. Guarda la clave de Google Maps para el perfil de producción:

```bash
npx eas-cli@latest env:set --name GOOGLE_MAPS_API_KEY --value <clave> --environment production --visibility sensitive
```

3. Comprueba que el perfil `production` de `movil/eas.json` apunta a producción (sección C1).

NOTA: Escribe la clave real (empieza con `AIza`), no el texto de ejemplo. Para cambiar una variable que ya existe, usa `npx eas-cli@latest env:update` (`env:set` no tiene `--force`). Para revisar el valor guardado: `npx eas-cli@latest env:list --environment production --include-sensitive` (o `--environment preview`). Cada perfil lee solo su entorno: la clave guardada para `preview` no sirve para `production`.

Problemas conocidos del APK (29 de noviembre):

| Síntoma | Causa | Arreglo |
|---|---|---|
| La app se cierra al abrir (`WorkDatabase_Impl`) | R8 de Expo SDK 58 borra un constructor de WorkManager (react-native-maps) | Ya corregido en `app.config.js` (R8 apagado) |
| "Build failed" en la fase "Read app config" | Falta `GOOGLE_MAPS_API_KEY` en el entorno de EAS de ese perfil (`preview` y `production` son entornos distintos). `app.config.js` detiene el build a propósito | Revisa con `env:list --environment production`; guárdala con `env:set ... --environment production` (paso 2) |
| Mapa negro o gris con el logo de Google | La clave en EAS es incorrecta | Revisa el valor con `env:list` y corrígelo con `env:update`; genera otro APK |
| "Email signups are disabled" al crear cuenta | Se apagó "Enable Email provider" en vez de "Confirm email" | Enciende el proveedor Email y deja apagado "Confirm email" |

### APK de prueba (domingo 29)

4. Ejecuta:

```bash
npx eas-cli@latest build -p android --profile pruebas
```

5. Espera el enlace de descarga (10 a 30 minutos, según la cola de EAS).
6. Abre el enlace en el Xiaomi 11T. Instala el APK.
7. Si Android pide permiso para "fuentes desconocidas", acepta solo para esta instalación.
8. Abre la app "ValpoCanchas Pruebas". Comprueba que el mapa muestra recintos. Los datos son los de la base de pruebas.

### APK final 1.0.0 (jueves 3)

9. Ejecuta:

```bash
npx eas-cli@latest build -p android --profile production
```

10. Instala el APK en el Xiaomi 11T y en un segundo celular.
11. Guarda el APK y el enlace de descarga para la presentación.

NOTA: El perfil `production` entrega un APK (no un AAB) y sube solo el número interno de versión. La versión visible sale de `movil/app.json`.

### Restringir la clave de Google Maps

1. Ejecuta `npx eas-cli@latest credentials`. Copia la huella SHA-1 de Android.
2. En Google Cloud, abre "APIs y servicios" y después "Credenciales".
3. Abre la clave de Maps. En "Restricciones de aplicaciones", elige "Apps para Android".
4. Agrega el paquete `cl.valpocanchas.app` con la huella SHA-1. Agrega también `cl.valpocanchas.app.pruebas` con la suya: cada app tiene su propia huella.
5. Guarda.

## E. Crear la cuenta de administración general

1. Abre el panel en la URL de Vercel.
2. Regístrate con tu correo.
3. En Supabase, abre "SQL Editor".
4. Pega el contenido de `supabase/consultas/hacer_superadmin.sql`.
5. Cambia `tu-correo@ejemplo.cl` por tu correo.
6. Toca "Run". El resultado debe mostrar una fila con `rol = superadmin`.
7. En el panel, cierra la sesión y vuelve a ingresar.
8. Comprueba que el inicio muestra el catastro completo con búsqueda.

## F. Mantener la base activa

La tarea `.github/workflows/mantener-activo.yml` consulta la base una vez al día. Así Supabase no pausa el proyecto antes de la defensa.

1. Une la rama de trabajo con `main` (pull request en GitHub).
2. En GitHub, abre "Actions" y después "Mantener Supabase activo".
3. Toca "Run workflow".
4. Comprueba que el resultado es verde y que la salida dice `HTTP 200`.

NOTA: Si la tarea falla, GitHub te envía un correo. Abre Supabase y restaura el proyecto (sección 0).

## Lista final (domingo 6)

- [ ] El panel abre en la URL de Vercel.
- [ ] Puedes ingresar como administración general y como dueño.
- [ ] El APK 1.0.0 está instalado en dos celulares.
- [ ] El mapa abre en menos de 3 s en 4G.
- [ ] Una reserva de prueba llega al calendario del dueño en tiempo real.
- [ ] La tarea "Mantener Supabase activo" está verde.
- [ ] Abriste el proyecto de producción el domingo 6 (el plan pide usarlo el día antes).

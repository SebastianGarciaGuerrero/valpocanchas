# Revisión de seguridad: 27 de diciembre de 2026

Se revisaron las migraciones, los permisos y políticas RLS, las funciones RPC, la app, el panel, los flujos de GitHub Actions, las dependencias y el historial del repo. Las fallas de la base se reprodujeron en un Postgres 16 local con las mismas migraciones. **No se consultó producción**: desde el entorno de la revisión no hay acceso a Supabase.

## Fallas corregidas

| N.º | Gravedad | Qué pasaba | Corrección |
|---|---|---|---|
| 1 | Alta | Un dueño podía leer el nombre y el teléfono de cualquier cuenta de la que supiera el id, con `crear_horario_fijo(..., p_jugador)`. Los id de los demás dueños son públicos (`recintos.admin_id`). La víctima además veía una reserva que no pidió. | Una hora fija solo se vincula a un jugador que ya reservó en ese recinto. |
| 2 | Media | El límite de 3 reservas se saltaba con solicitudes simultáneas: 6 enviadas a la vez, 6 aceptadas. Una persona podía llenar una cancha. | Las solicitudes de un mismo jugador se procesan de a una. |
| 3 | Media | Si se ocultaba un recinto, "Mis reservas" se cerraba para quienes habían reservado ahí. | Esas personas siguen viendo el recinto en su reserva. La app además tolera que falte. |
| 4 | Baja | Las canchas y el horario de un recinto oculto se leían sin sesión. | Se ven solo si se ve el recinto. |
| 5 | Baja | El nombre y el teléfono no tenían largo máximo. | 120 y 30 caracteres. |
| 6 | Baja | El panel se podía incrustar en otra página para engañar al dueño y que hiciera clic en "Aprobar". | Encabezados de seguridad en `admin/vercel.json` (CSP, `X-Frame-Options` y otros). |
| 7 | Baja | Android copiaba la sesión guardada al respaldo de Google. | `allowBackup: false`. Rige desde el próximo APK. |
| 8 | Baja | Cuatro herramientas de compilación tenían versiones vulnerables (una crítica: `cross-spawn`). No van dentro del APK. | Actualizadas. |
| 9 | Baja | Los flujos de GitHub Actions no limitaban sus permisos. | `contents: read`. |

Los puntos 1 a 5 están en `supabase/migrations/20261227000000_refuerzo_seguridad.sql`, con pruebas en `supabase/tests/`.

## Lo que ya estaba bien

- La doble reserva (CP-002) es imposible: la impide la base.
- El rol nunca viene del cliente y nadie puede subirse de rol.
- Un jugador no ve las reservas ni los datos de otro.
- No se encontraron claves secretas en el repo. Las que están son públicas por diseño.
- El panel no tiene dependencias con vulnerabilidades conocidas.

## Pasos manuales

1. En producción, abre el SQL Editor de Supabase, pega el contenido de la migración y ejecútala una vez. Hasta entonces, los puntos 1 a 5 siguen abiertos.
2. En Supabase, abre "Authentication" y sube el largo mínimo de la contraseña a 8. La app y el panel piden 8, pero esa revisión está solo en la pantalla.
3. Activa "Confirm email" cuando el SMTP funcione. Sin eso, una persona puede crear muchas cuentas y saltarse el límite de 3 reservas.
4. Comprueba que la clave de Google Maps está restringida al paquete y a la huella SHA-1 (`docs/PRODUCCION.md`).
5. Genera un APK nuevo.

## Pendiente

- Quedan vulnerabilidades moderadas en `movil/`, todas por `minimatch` en herramientas de desarrollo. Se arreglan al subir la versión de Expo, y ese cambio exige probar en el celular.
- No hay forma de borrar la cuenta ni política de privacidad (ver `docs/ROADMAP.md`).

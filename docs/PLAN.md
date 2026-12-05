# Plan ValpoCanchas: 9 de noviembre al 7 de diciembre de 2026

Tiempo disponible: unas 2 horas diarias, cerca de 56 horas en total. Las funcionalidades se congelan el **jueves 3 de diciembre**; después solo se corrigen errores.

## Alcance

**Dentro:**
- RF-01: registro e inicio de sesión (correo y contraseña) en web y móvil.
- RF-02: mapa con todo el catastro; los pines se agrupan si hay muchos.
- RF-03: reserva por bloques. La solicitud queda pendiente hasta que el dueño la aprueba. El jugador cancela con 48 h o más de anticipación. Incluye horas fijas semanales y bloqueos manuales.
- RF-04: el dueño edita su recinto, canchas, precios y horario. El administrador general crea recintos del catastro y los activa.
- RF-05: "Mis reservas", futuras y pasadas.
- Disponibilidad en tiempo real.
- APK Android instalable y panel web publicado en Vercel.

**Fuera por ahora:** pagos, notificaciones push, encuesta automática después del partido (la encuesta se hace con Google Forms), modo sin conexión, iOS, ligas y torneos. Orden propuesto para después de la demo: `docs/ROADMAP.md`.

## Semana 1 (9 al 15 de noviembre): cimientos y datos

- [x] Repo en GitHub, proyecto Supabase (quedó en us-west-2), cuenta Expo y clave de Google Maps para Android.
- [x] Migraciones aplicadas en Supabase; las pruebas de la base corren en GitHub Actions.
- [x] Catastro cargado: 6 recintos del IND (coordenadas leídas de sus enlaces de Google Maps) y 45 de OpenStreetMap, 62 canchas.
- [ ] Planilla de complejos privados (nombre, dirección, teléfono, Instagram, canchas y precios). El importador ya existe: llenar `datos/fuentes/privados_*.csv` y correr `python datos/importar_planilla.py`. Al 5 de diciembre los dos CSV solo tienen los encabezados.
- [x] `movil/` (Expo SDK 58, Expo Router, TS) y `admin/` (Vite, React, TS, Tailwind) con registro, inicio de sesión y recuperar contraseña, probados contra Supabase.
- [x] Probar en tu celular y en el navegador; registrarte y quedar como administrador general. Hecho el 29 de noviembre: superadmin asignado en producción y app probada con el APK.
- **Entregable:** inicio de sesión en web y móvil, y recintos reales en la base.

## Semana 2 (16 al 22 de noviembre): mapa y ficha en el móvil

- [x] Mapa centrado en Valparaíso sin esperar el GPS; pines distintos para recintos activos (relleno) y de catastro (hueco); agrupación de pines; botón "Mi ubicación"; modo oscuro; vista de lista alternativa.
- [x] Ficha en un panel inferior: canchas (tipo, superficie, techada, iluminación, precio), administración, "Cómo llegar" y contacto (llamar o WhatsApp) cuando hay teléfono. Falta la foto.
- [x] Filtros: reservables, tipo de cancha, superficie, techada e iluminación.
- [x] Probar el mapa en el celular y corregir lo que aparezca. Probado con el APK el 29 de noviembre (se corrigieron el cierre al abrir y el mapa negro).
- [x] Primer APK instalado en el Xiaomi 11T (`eas build`, pasos en `movil/CLAUDE.md`). Hecho el 29 de noviembre.
- **Entregable:** APK n.º 1 con el mapa real.

## Semana 3 (23 al 29 de noviembre): reservas de punta a punta

- [x] Móvil: cancha → día → bloques libres → solicitar. "Mis reservas" y cancelar. Tras ingresar o registrarse, la app vuelve a la reserva en curso.
- [x] Tiempo real: la disponibilidad se actualiza sola (`ocupacion`) y también "Mis reservas" y el calendario del dueño (`reservas`). Medido: 1,6 s entre el bloqueo del dueño y el cambio en la pantalla del jugador.
- [x] Panel del dueño: calendario semanal por cancha, aprobar o rechazar, bloquear horas, horas fijas, editar recinto, canchas, precios y horario.
- [x] Panel del administrador general: catastro con búsqueda, crear y editar recintos, activar recinto con el correo del dueño, devolver al catastro u ocultar. Programado, pero falta probarlo con la cuenta de administración general (las pruebas automáticas usaron cuentas de dueño y jugador).
- [x] Foto del recinto: el dueño la sube en el panel (se reduce sola a 1600 px) y la app la muestra en la ficha.
- [x] Métricas por cancha y semana en el calendario: ocupación, reservas confirmadas, solicitudes por responder e ingresos estimados.
- [x] Editar nombre y teléfono en el perfil de la app.
- [ ] Activar el primer recinto real (Bellavista u otro) y probar el flujo en el celular.
- **Entregable:** flujo jugador → dueño completo en dispositivos reales.

## Semana 4 (30 de noviembre al 6 de diciembre): pruebas reales y presentación

Cambio del 28 de noviembre: el proyecto de producción se crea **antes** de las pruebas, para que el dueño y los jugadores se registren una sola vez y sus datos queden para la demo. Procesos y diagramas en `docs/PROCESOS.md`.

- [x] Preparado en el repo: `supabase/armar_base.py` (base completa), plantillas de correo en español, consultas de métricas y de superadmin, perfil de EAS que entrega el APK 1.0.0, tarea diaria que mantiene Supabase activo, clubes OODD sugeridos en horas fijas, importador de la planilla y los procedimientos `docs/PRODUCCION.md`, `docs/PRUEBAS.md` y `docs/DEMO.md`.
- [x] Domingo 29: proyecto actual restaurado; `valpocanchas-prod` creado en São Paulo con la base completa (51 recintos, 62 canchas); `admin/.env` y `movil/.env` apuntan a producción.
- [x] Domingo 29: APK de prueba funcionando en el Xiaomi 11T con producción (mapa, catastro y registro); superadmin asignado.
- [x] Lunes 30: un solo "Guardar cambios" en la configuración del recinto, aviso de solicitudes en el inicio del panel y cerrar la ficha arrastrando. Quedó en una rama sin fusionar; se trajo el 5 de diciembre.
- [x] Sábado 5: revisión de UX/UI de la app y del panel, con 13 correcciones (`docs/REVISION_UX.md`) y roadmap para después de la demo (`docs/ROADMAP.md`).
- [ ] Pendiente: SMTP con Brevo; publicar en Vercel; activar el primer recinto real (`docs/PRODUCCION.md`).

Al 5 de diciembre el repo no tiene registro de las casillas siguientes: `docs/PRUEBAS.md` no tiene errores ni cifras del piloto y no hay APK 1.0.0. Marca cada una cuando la termines.

- [ ] Lunes 30 a miércoles 2: prueba con el administrador real y 10 jugadores (encuesta en Google Forms); CP-001 y CP-002 con dos celulares; corrección de errores (`docs/PRUEBAS.md`).
- [ ] Jueves 3: congelar funcionalidades; APK final 1.0.0 (`--profile production`). El APK tiene que salir de una rama con las correcciones del 5 de diciembre.
- [ ] Viernes 4 y sábado 5: actualizar la presentación con capturas y cifras reales (`supabase/consultas/metricas_piloto.sql`); grabar un video de respaldo de la demo; ensayar (`docs/DEMO.md`).
- [ ] Domingo 6: holgura y lista del día anterior.

## Si vamos atrasados, se recorta en este orden

1. Filtros del mapa.
2. Pantalla de horas fijas (se cargan por SQL).
3. Tiempo real (se refresca al volver a la pantalla).
4. Edición del horario de atención (se carga por SQL).

## Riesgos

| Riesgo | Qué hacemos |
|---|---|
| Supabase gratis pausa los proyectos que pasan una semana sin uso (pasó el 28 de noviembre) | Tarea diaria `.github/workflows/mantener-activo.yml` (corre desde `main`) y abrirlo el día antes de la defensa |
| EAS Build gratis tiene cola de espera | No dejar el APK para el último día |
| El catastro IND trae pocos recintos | Complementar con OpenStreetMap y la planilla manual |
| La transparencia municipal demora hasta 20 días hábiles | Pedirla esta semana |
| Mala señal 4G en la sala | Video de respaldo de la demo |
| El correo gratis de Supabase solo envía a tu cuenta y 2 por hora | Confirmación de correo desactivada en el prototipo. Antes de las pruebas con jugadores, SMTP con Brevo y plantillas en español (`docs/PRODUCCION.md`, sección B) |

## Pantallas

**App móvil (jugador)**
1. Mapa (inicio): pines, búsqueda y filtros.
2. Ficha del recinto (panel inferior que se expande).
3. Elegir cancha, día y bloque.
4. Confirmar la solicitud.
5. Mis reservas (próximas y pasadas), con opción de cancelar.
6. Inicio de sesión, registro y recuperar contraseña.
7. Perfil: nombre, teléfono, cerrar sesión.

**Panel web (dueño)**
1. Inicio de sesión.
2. Calendario semanal por cancha, con las solicitudes pendientes destacadas.
3. Solicitudes pendientes (lista para aprobar rápido).
4. Horas fijas.
5. Mi recinto: datos, foto, canchas, precios y horario.

**Panel web (administración general)**
1. Catastro: tabla y mapa, con filtro por estado y fuente.
2. Crear o editar un recinto (ubicándolo en el mapa).
3. Activar un recinto y asignar a su dueño.

## Decisiones tomadas (se pueden cambiar)

- Una solicitud pendiente ya ocupa el bloque: gana quien pide primero. Si el dueño la rechaza, el bloque se libera.
- Un jugador puede tener como máximo 3 reservas futuras activas.
- Se reserva como máximo 30 días hacia adelante.
- Los bloques parten a la hora de apertura y duran lo que diga la cancha (60, 90 o 120 minutos).
- Supabase de desarrollo quedó en la región us-west-2 (Oregón): unos 100 a 150 ms más por consulta que São Paulo. El proyecto de producción (`valpocanchas-prod`) va en São Paulo.
- La URL y la clave *publishable* de Supabase están en `admin/.env` y `movil/.env`, dentro del repo: son públicas por diseño (van dentro de la app) y la seguridad la dan las políticas RLS. La clave secreta nunca va al repo.
- El asesor de seguridad de Supabase deja 9 advertencias: son las funciones que la app llama a propósito (reservar, cancelar, responder, bloquear, horas fijas, activar recinto y disponibilidad). Cada una valida por dentro quién la llama. Las funciones internas están en el esquema `privado`, que la API no publica.
- Mapa: Google Maps en la app y OpenStreetMap en el panel web. En Android el mapa sin Map ID no se cobra por carga; Google solo pide una cuenta de facturación. El catastro es independiente del proveedor de mapas, así que más adelante se puede pasar a MapLibre + OpenStreetMap sin tocar los datos.

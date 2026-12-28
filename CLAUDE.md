# CLAUDE.md

Guía para Claude Code en este repositorio.

## Proyecto

ValpoCanchas: proyecto de título (IACC, Técnico Superior en Informática). Catastro georreferenciado de los recintos deportivos de Valparaíso, con reservas en los recintos que su dueño activa. Se presenta con demo el 7 de diciembre de 2026. El informe ya está aprobado: el código tiene que cumplir lo que el informe promete (RF-01 a RF-05, RNF-01 a RNF-03, casos CP-001 y CP-002). Plan y alcance en `docs/PLAN.md`.

## Estructura

- `movil/`: app de jugadores. Expo (React Native) + TypeScript + Expo Router + react-native-maps (Google en Android) + TanStack Query + supabase-js. Se entrega como APK (EAS Build).
  Cuenta Expo: `zvztn`. Supabase: producción `valpocanchas-prod` (São Paulo, ref `ujfkyomfwigkorcihtbs`, el que usan `admin/.env` y `movil/.env`) y desarrollo `valpocanchas` (Oregón).
- `admin/`: panel web para dueños y administración general. Vite + React + TypeScript + Tailwind + TanStack Query. Se publica en Vercel. Páginas: catastro o mis recintos (`Inicio`), configuración del recinto (`RecintoConfig`: datos, canchas, horario y activación), `RecintoNuevo` y `Calendario` (solicitudes, grilla semanal, horas fijas). Las coordenadas se pegan como "latitud, longitud" (`lib/coordenadas.ts`).
- `supabase/migrations/`: esquema SQL escrito a mano, una migración por cambio (`AAAAMMDDHHMMSS_descripcion.sql`).
- `supabase/tests/`: pruebas de las reglas en la base. Corren en GitHub Actions (`.github/workflows/pruebas-bd.yml`).
- `supabase/carga/`: medición de carga en una base local (`medir.sh muni|region`). Resultados, límites de los planes y costos en `docs/ESCALA.md`.
- `datos/`: scripts de importación (catastro IND, OpenStreetMap, planilla manual, organizaciones OODD) y los archivos fuente.
- `supabase/consultas/`: SQL de solo lectura para el SQL Editor (métricas del piloto) y la asignación del superadmin. `supabase/plantillas/`: correos de Auth en español.
- `docs/`: entornos y paso a producción (`ENTORNOS.md`), plan (`PLAN.md`), procesos y diagramas (`PROCESOS.md`), producción (`PRODUCCION.md`), pruebas reales (`PRUEBAS.md`), demo (`DEMO.md`), revisión de UX (`REVISION_UX.md`), revisión de seguridad (`REVISION_SEGURIDAD.md`) y roadmap después de la demo (`ROADMAP.md`). Los procedimientos se escriben con reglas ASD-STE100 en español (ver `PROCESOS.md`, sección 1).

## Comandos

```bash
cd admin && npm install && npm run dev                     # panel web en :5173 (base de pruebas)
cd admin && npm run build && npm run lint                  # revisar el panel
cd movil && npm install && npm start                       # app: escanear el QR con Expo Go (base de pruebas)
cd movil && npx tsc --noEmit && npx expo lint              # revisar la app
python datos/importar_catastro.py                          # regenera supabase/datos/catastro_ind.sql
python datos/importar_osm.py [--descargar]                 # regenera supabase/datos/catastro_osm.sql
python datos/importar_planilla.py                          # regenera supabase/datos/catastro_manual.sql
python datos/importar_municipal.py                         # regenera supabase/datos/catastro_municipal.sql
python datos/importar_organizaciones.py                    # regenera admin/src/datos/clubes.ts
python supabase/armar_base.py [--aplicar <ref>]            # SQL completo de una base nueva
python supabase/migrar.py <pruebas|produccion> [--simular] # aplica las migraciones que faltan (lo normal: lo hace publicar.yml)
```

Pruebas de la base: ver `.github/workflows/pruebas-bd.yml` (Postgres 16 + `supabase/tests/`).
Orden para una base nueva: `supabase/migrations/*.sql` en orden y después `supabase/datos/catastro_ind.sql`, `catastro_osm.sql`, `catastro_manual.sql` y `catastro_municipal.sql` (`supabase/armar_base.py` los junta). La tarea `mantener-activo.yml` consulta la base a diario para que Supabase no la pause.

## Entornos (guía en `docs/ENTORNOS.md`)

- `main` = pruebas; rama `produccion` = producción. Al unir a cada una, `.github/workflows/publicar.yml` revisa todo, aplica las migraciones que faltan y publica la actualización de la app. El panel lo publica Vercel.
- Los PR van a `main` y se unen cuando todas las revisiones están verdes. A `produccion` solo se llega con un PR desde `main`, y lo une Seba.
- Un PR nunca apunta a la base real: las vistas previas de Vercel, `npm run dev` y `npm start` usan la base de pruebas.
- **Migraciones compatibles hacia atrás**: hay teléfonos con la versión anterior de la app. Primero se agrega lo nuevo; lo viejo se borra en otra publicación, cuando ya nadie lo usa. Una migración ya unida a `main` no se edita: se corrige con otra.

## Reglas (no negociables)

- **La base es la fuente de verdad.** Toda escritura en `reservas` pasa por funciones RPC: `solicitar_reserva`, `cancelar_reserva`, `responder_reserva`, `bloquear_horario`, `crear_horario_fijo`, `terminar_horario_fijo`. Los recintos se activan con `activar_recinto_por_correo` (el panel no conoce los id de usuario) y cambian de estado con `cambiar_estado_recinto`. Nunca insertar ni actualizar `reservas` desde el cliente.
- **Sin traslapes**: la restricción `reservas_sin_traslape` (exclusión por rango de tiempo) es la que impide la doble reserva. No confiar en validaciones del frontend.
- **Errores**: cada RPC levanta un `hint` estable (`HORARIO_OCUPADO`, `NO_DISPONIBLE`, `FUERA_DE_PLAZO`, `LIMITE_RESERVAS`, `NO_ENCONTRADA`, `SIN_PERMISO`, `SIN_UBICACION`, `TRANSICION_INVALIDA`, `SIN_SESION`, `NO_VIGENTE`). El frontend decide por el `hint`, no por el texto.
- **Sin DELETE**: un recinto se oculta (`estado = 'oculto'`), una cancha se desactiva (`activa = false`). Solo `horarios_atencion` admite borrar filas.
- **Tabla nueva** → RLS activado, `revoke` + `grant` explícitos (Supabase da todo a `anon`/`authenticated` por defecto) y pruebas en `supabase/tests/reglas_reserva.test.sql`.
- **Políticas RLS**: las funciones van como `(select f())` y las canchas de un dueño como `cancha_id in (select privado.mis_canchas())`. Una función por fila, como `administra_cancha(cancha_id)`, frena toda la base con muchas reservas.
- **Listas que crecen** (recintos, solicitudes): se leen con `leerTodo` (`lib/paginas.ts`), porque Supabase corta en 1.000 filas sin avisar.
- **Fechas** en `timestamptz`; los bloques se arman y se muestran en `America/Santiago`. Nunca usar `toISOString()` para mostrar fechas.
- **Montos**: `precio_hora` es un entero en pesos chilenos (sin decimales). Se muestra como `$25.000`.
- **Datos personales**: los datos de un jugador solo los ven él mismo y el dueño del recinto donde reservó. La disponibilidad pública (`disponibilidad()` y la tabla `ocupacion`) nunca dice quién reservó. Los datos de prueba van anonimizados.
- **Roles**: `jugador`, `admin_recinto`, `superadmin`. El rol nunca viene del cliente; el superadmin se asigna a mano en SQL.
- **Estados de recinto**: `catastro` (visible con su contacto, sin reservas), `activo` (recibe reservas; exige dueño y ubicación), `oculto`.
- **Tiempo real**: la app escucha los cambios de `ocupacion` filtrados por `cancha_id` y vuelve a pedir `disponibilidad`. "Mis reservas" y el calendario del panel escuchan `reservas` (Realtime respeta RLS).
- **Bloques**: los calcula la base con `disponibilidad(cancha, fecha)`. La app y el calendario del panel los piden; ninguno decide por su cuenta qué hora existe o está libre.
- **Horas fijas**: `crear_horario_fijo` crea una reserva confirmada por semana y salta las fechas que ya pasaron.
- **Fotos**: bucket público `recintos` de Supabase Storage, una carpeta por recinto (`<id>/<archivo>.jpg`). Solo el dueño o la administración general suben y borran (políticas en la migración `fotos_recintos`). El panel reduce la imagen antes de subirla (`admin/src/lib/fotos.ts`) y guarda la URL en `recintos.imagen_url`.

## UI

- Español de Chile, tuteo.
- Móvil: Mobile First y modo oscuro según el sistema (RNF-02). El mapa abre centrado en Valparaíso sin esperar el GPS (RNF-01: carga en menos de 3 s en 4G).
- Los estados nunca se distinguen solo por color: pines y calendario llevan además forma, ícono o texto (rojo/verde no basta).
- Áreas táctiles de 44 px o más.
- Movimiento: duraciones y curvas de transitions.dev, en `movil/src/lib/movimiento.ts` y `admin/src/index.css`. Siempre se apaga con "menos movimiento" del sistema.
- Google Maps se usa **sin Map ID**: así la carga del mapa en Android no tiene costo. El modo oscuro va con `customMapStyle` (JSON local), nunca con estilos en la nube. Sin Street View.

## Fuentes de datos

- Catastro IND (transparencia BA002T0007721): recintos fiscales. En la comuna son 5 recintos y 7 sectores. Cada sector, que trae su propio enlace de Google Maps, se importa como un recinto aparte.
- Organizaciones deportivas de Valparaíso (transparencia OODD): 456 filas, 454 organizaciones sin dirección (163 declaran fútbol). El panel las sugiere al crear una hora fija (`admin/src/datos/clubes.ts`) y sirven como argumento de demanda.
- OpenStreetMap (`leisure=pitch`): mostrar la atribución "© OpenStreetMap contributors" donde aparezcan esos datos (licencia ODbL).
- Listado de la Municipalidad (diciembre de 2026, 48 recintos): `datos/fuentes/municipal_recintos.csv`. Cruza con los que ya estaban (columna `existente`) y no trae coordenadas: los que faltan salen en el panel con "Falta ubicación" y no aparecen en la app. `publicar.yml` lo carga solo cuando cambia (`migrar.py --datos`).
- Planilla manual de complejos privados: `datos/fuentes/privados_recintos.csv` y `privados_canchas.csv` (formato en `datos/importar_planilla.py`).

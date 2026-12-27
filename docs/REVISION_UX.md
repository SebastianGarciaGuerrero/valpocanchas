# Revisión de UX/UI: 5 de diciembre de 2026

Revisión de la app (jugador) y del panel web (dueño y administración general), dos días antes de la demo. Se corrigió lo que confunde, lo que hace fallar una tarea y lo que rompe una regla del proyecto (`CLAUDE.md`). Lo demás quedó anotado aquí y en `docs/ROADMAP.md`.

## Cómo se revisó

- Lectura de todas las pantallas de `movil/src/app/` y `admin/src/paginas/`, junto con las funciones de la base que deciden lo que ve el jugador (`disponibilidad`, `solicitar_reserva`, `cancelar_reserva`).
- Capturas del panel en computador (1280 px) y en celular (390 px), en modo claro y oscuro.
- Capturas de la app con el export web (`npx expo export --platform web`). En web el mapa es un esquema; el resto de las pantallas es igual al APK.
- Las capturas usaron datos ficticios (el navegador respondía en lugar de Supabase). No se tocó la base de producción.
- Verificación: `npx tsc --noEmit`, `npx expo lint` y `npx expo export --platform android` en `movil/`; `npm run build` y `npm run lint` en `admin/`.

Gravedad, con la misma escala de `docs/PRUEBAS.md`: **Alta** impide reservar o expone datos. **Media** confunde, pero la tarea se termina. **Baja** es un detalle visual.

## Corregido

| N.º | Parte | Pantalla | Qué pasaba | Gravedad | Corrección |
|---|---|---|---|---|---|
| 1 | App | Mis reservas | El botón "Cancelar reserva" aparecía aunque faltaran menos de 48 h. Al tocarlo, la base siempre lo rechazaba (`FUERA_DE_PLAZO`). Pasa con casi todas las reservas para hoy o mañana. | Media | Si ya no se puede cancelar, la tarjeta lo explica y ofrece "Llamar al recinto". La base sigue siendo la que decide. |
| 2 | App | Reservar y Mis reservas | El precio era el precio por hora, sin decirlo. En un bloque de 90 minutos a $35.000 la hora, la app mostraba $35.000 y el valor real es $52.500. | Media | Se muestra el valor del bloque completo: "$52.500 por 1 h 30 min". Es el mismo cálculo de los ingresos estimados del panel. |
| 3 | App | Reservar | Al pedir una hora para dentro de menos de 48 h, nada avisaba que después no se podría cancelar. | Media | Aviso bajo la hora elegida: "después de pedirla no podrás cancelarla desde la app". |
| 4 | App | Reservar | Las horas de hoy que ya pasaron aparecían como "Ocupada", tachadas. | Media | Dicen "Ya pasó". Si pasaron todas: "Ya pasaron todas las horas de este día. Prueba con mañana." |
| 5 | App | Reservar | Si otra persona tomaba la hora elegida (tiempo real), la selección desaparecía sin explicación. Es justo lo que se ve en CP-002. | Media | Aviso: "La hora de las 19:00 se acaba de ocupar. Elige otra." |
| 6 | App | Ficha del recinto | El botón de WhatsApp usaba el número tal cual. Si el dueño lo escribía sin +56 ("9 1234 5678"), el enlace abría un número que no existe. | Media | A los números de 9 dígitos se les agrega el 56. |
| 7 | Panel | Calendario | Rechazar una solicitud, anular una reserva y terminar una hora fija se hacían con un solo clic. Terminar una hora fija libera todas las fechas futuras de un equipo. | Media | Estas acciones preguntan antes ("¿Rechazar a Tomás P.? Sí, rechazar / No"). Bloquear y desbloquear siguen siendo de un clic. |
| 8 | Panel | Calendario | "Por responder" contaba solicitudes cuya hora ya pasó: decía 2 mientras la lista decía 1. | Media | Cuenta solo las que se pueden responder. En la grilla, una solicitud vencida dice "Sin respuesta". |
| 9 | Panel | Calendario, en celular | La grilla abría en el lunes y el día de hoy quedaba fuera de la pantalla. Al desplazarla, se perdía la columna de horas. | Media | La grilla se desplaza sola hasta hoy y la columna de horas queda fija. |
| 10 | Panel | Catastro | La fuente aparecía como código ("OSM") y faltaba la atribución de OpenStreetMap que exige la licencia ODbL (regla de `CLAUDE.md`). | Media | Nombre de la fuente y nota "© OpenStreetMap contributors (licencia ODbL)" bajo la tabla. |
| 11 | Panel | Encabezado, en celular | Nombre, rol y "Cerrar sesión" se apretaban en cuatro líneas. | Baja | En celular solo queda "Cerrar sesión"; márgenes más chicos. |
| 12 | Panel | Calendario | Pestañas de cancha y flechas de semana medían 40 px (la regla pide 44 px o más). | Baja | 44 px. |
| 13 | App | Reservar | Con lector de pantalla, las opciones de cancha, día y hora no anunciaban si estaban elegidas. | Baja | Usan el estado `checked` de los botones de opción. |

## Queda pendiente (no se tocó por el congelamiento)

| N.º | Parte | Pantalla | Qué pasa | Gravedad | Propuesta |
|---|---|---|---|---|---|
| 14 | App | Mapa | No hay búsqueda por nombre. `docs/PLAN.md` la lista en las pantallas. | Media | Campo de búsqueda sobre los filtros (funcionalidad nueva: después de la demo). |
| 15 | Base | Solicitudes | Una solicitud sin respuesta queda "pendiente" para siempre, aunque su hora ya pasó. | Media | Que venza sola (estado nuevo o tarea programada). Ver `docs/ROADMAP.md`. |
| 16 | Base | Cancelar | Una solicitud pendiente tampoco se puede cancelar dentro de las 48 h, aunque el recinto aún no la confirma. | Media | Decidir si la regla de 48 h vale solo para reservas confirmadas. Cambia la regla del informe: después de la defensa. |
| 17 | App | Mis reservas | "Próximas" mezcla reservas canceladas y rechazadas con las vigentes. | Baja | Llevarlas al final o a "Anteriores". |
| 18 | App | Mis reservas | No hay "Cómo llegar" ni dirección en una reserva confirmada (los datos ya llegan en la consulta). | Baja | Botón "Cómo llegar" en las próximas confirmadas. |
| 19 | App | Mapa | El aviso de permiso de ubicación no se puede cerrar. | Baja | Botón para cerrarlo o que se oculte solo. |
| 20 | Panel | Solicitudes | El teléfono del jugador no es un enlace: en el celular no se puede tocar para llamar. | Baja | Enlace `tel:`. |
| 21 | Panel | Diálogo del calendario | Al abrir el diálogo, el foco del teclado no entra en él. | Baja | Mover el foco al primer botón y devolverlo al cerrar. |
| 22 | Panel | Horas fijas | Las fechas "Desde" y "Hasta" usan el formato del navegador: en un navegador en inglés se ven como mes/día/año. | Baja | Para la demo, usar un navegador en español. |

## Para la demo

- Escena de CP-002: si el segundo celular ve la hora ocupada antes de tocar "Solicitar reserva", ahora aparece el aviso del punto 5. Es otro resultado correcto: la base no permitió la doble reserva.
- Escena del dueño: "Rechazar" pide confirmación (punto 7). Ensaya ese clic extra.
- El APK que está en el Xiaomi no tiene estas correcciones de la app (puntos 1 a 6 y 13). Para mostrarlas, genera el APK 1.0.0 desde esta rama.

## Revisión del 27 de diciembre de 2026 (movimiento, con transitions.dev)

El escáner de [transitions.dev](https://github.com/Jakubantalik/transitions.dev) dio 100 de 100 en la app y en el panel, pero ese puntaje no dice mucho: mide si las animaciones que hay están mal hechas, y casi no había. La revisión se hizo a mano con su escala de duraciones y curvas.

| Pantalla | Antes | Ahora |
|---|---|---|
| Panel: diálogo del calendario | Aparecía de golpe y el teclado seguía en la página de atrás | Abre en 250 ms, el foco entra y vuelve al cerrar (cierra el n.º 21) |
| Panel: botones y errores | Sin respuesta al presionar | Se hunden al 97 %. Un error se sacude una vez |
| Panel y app: carga | Texto "Cargando" o rueda, y la pantalla saltaba | Siluetas del mismo tamaño que el contenido |
| App: ficha del recinto | 180 ms con curva genérica | 400 ms con frenado suave, como una hoja que sube |
| App: solicitud enviada | Ícono fijo | Visto bueno con un rebote corto |
| App: listas y horarios | Aparecían de golpe | Entran escalonados, 40 ms entre cada uno |

Las animaciones se apagan si la persona pidió menos movimiento en su sistema. Los valores están en `movil/src/lib/movimiento.ts` y `admin/src/index.css`.

También quedaron resueltos los n.º 14 (búsqueda), 17 (canceladas fuera de "Próximas"), 18 ("Cómo llegar"), 19 (cerrar el aviso de ubicación) y 20 (teléfono tocable). El n.º 15 se resolvió solo en pantalla: una solicitud vencida dice "El recinto no respondió". Además se corrigió un error que no estaba en la lista: en el celular, el calendario del panel medía 724 px de ancho en una pantalla de 390 px.

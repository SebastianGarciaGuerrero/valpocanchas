# ValpoCanchas: contexto para preparar la presentación

Resumen para subir a un Proyecto de Claude junto con el informe aprobado, la plantilla del IACC y la presentación de la semana 9. Estado al 30 de noviembre de 2026. Defensa: lunes 7 de diciembre de 2026.

## El proyecto en una frase

Catastro georreferenciado de los recintos deportivos de Valparaíso, con reservas en línea en los recintos que su dueño activa.

## Problema

- Reservar una cancha en Valparaíso hoy se hace por WhatsApp, llamadas o en persona.
- No hay un lugar público que muestre qué canchas existen, dónde están y cómo contactarlas.
- Demanda: 454 organizaciones deportivas inscritas en Valparaíso (nómina del IND), 163 de ellas declaran fútbol, baby fútbol o futsal.

## Solución

| Parte | Para quién | Tecnología |
|---|---|---|
| App Android (APK) | Jugadores: mapa, ficha del recinto, reservas, "Mis reservas" | Expo (React Native), TypeScript, Google Maps |
| Panel web (Vercel) | Dueños: calendario, solicitudes, horas fijas, configuración. Administración general: catastro y activación | React, Vite, Tailwind |
| Base de datos | Reglas de negocio, seguridad y tiempo real | Supabase (PostgreSQL), São Paulo |

Idea central de la arquitectura: **la base decide; la app y el panel solo muestran.** Toda reserva pasa por funciones de la base que validan las reglas. Una restricción de exclusión en PostgreSQL impide la doble reserva aunque dos personas toquen al mismo tiempo.

## Requisitos del informe

| Requisito | Cómo se cumple | Evidencia |
|---|---|---|
| RF-01 Registro e inicio de sesión | Correo y contraseña en app y panel | Prueba manual |
| RF-02 Mapa con pines agrupados | Google Maps, agrupación por zoom, pin relleno (reserva) y hueco (catastro) | Prueba manual |
| RF-03 Reserva por bloques, aprobación del dueño, cancelación con 48 h, horas fijas y bloqueos | Funciones en la base | 55 verificaciones automáticas en cada cambio |
| RF-04 El dueño configura; la administración general crea y activa | Panel web | Pruebas de permisos + prueba manual |
| RF-05 Mis reservas, futuras y anteriores | App | Prueba manual |
| RNF-01 Mapa en menos de 3 s en 4G | El mapa abre en Valparaíso sin esperar el GPS | Medición con cronómetro (completar) |
| RNF-02 Mobile First y modo oscuro | Tema claro y oscuro según el sistema | Prueba manual |
| RNF-03 | (copiar del informe) | |
| CP-001 Reserva exitosa | Solicitud pendiente, el dueño la confirma, la app se actualiza sola | Automática + dos celulares |
| CP-002 Doble reserva simultánea | La base deja una sola reserva; el segundo jugador ve "alguien ganó esta hora" | Automática (dos conexiones) + dos celulares |

## Cifras actuales

- 51 recintos en el catastro (6 del IND y 45 de OpenStreetMap) y 62 canchas.
- 55 verificaciones automáticas de reglas + prueba de concurrencia CP-002, en cada cambio (GitHub Actions).
- 1,6 s entre un cambio del dueño y el cambio en la pantalla del jugador (tiempo real).
- Seguridad: políticas por fila (RLS). Un jugador solo ve sus reservas; la disponibilidad pública nunca dice quién reservó.

Cifras del piloto, por completar después de las pruebas (lunes 30 a miércoles 2): jugadores, solicitudes, tiempo de respuesta del dueño, carga del mapa en 4G, puntaje SUS, tareas terminadas sin ayuda. Se obtienen con `supabase/consultas/metricas_piloto.sql` y la encuesta (`docs/PRUEBAS.md`).

## Plan y avance (4 semanas)

| Semana | Entregable | Estado |
|---|---|---|
| 1 (9 al 15 nov) | Inicio de sesión y catastro | Hecho |
| 2 (16 al 22 nov) | Mapa y ficha del recinto | Hecho |
| 3 (23 al 29 nov) | Reservas de punta a punta, tiempo real, panel del dueño | Hecho |
| 4 (30 nov al 6 dic) | Producción, pruebas reales, presentación | En curso: producción lista, APK funcionando |

## Problemas reales que resolvimos (sirven para "lecciones aprendidas")

1. **Supabase gratis pausa el proyecto tras 7 días sin uso.** Solución: tarea diaria en GitHub que consulta la base.
2. **El APK se cerraba al abrir.** Expo SDK 58 activa un optimizador (R8) que borraba código de la librería de mapas. Solución: desactivarlo con `expo-build-properties`.
3. **Mapa negro.** La clave de Google Maps guardada en EAS era un texto de ejemplo. Solución: guardar la clave real y generar otro APK.
4. **Doble reserva.** No se confía en la app: una restricción de exclusión en PostgreSQL la impide.

## Fuera del alcance (trabajo futuro)

Pagos en línea, notificaciones push, iOS, modo sin conexión, ligas y torneos.

## Guion de la demo (8 min)

1. Mapa y catastro (RF-02, RNF-01, RNF-02).
2. Reserva: solicitar en la app, aparece sola en el panel, el dueño confirma (RF-01, RF-03, RF-05, CP-001).
3. Doble reserva con dos celulares (CP-002).
4. Panel del dueño: aviso de solicitudes, calendario, hora fija con un club de Valparaíso, bloqueo (RF-03, RF-04).
5. Administración general: catastro y activación (RF-04).

Detalle completo, plan B y lista del día anterior: `docs/DEMO.md`. Diagramas (arquitectura, modelo de datos, estados, secuencias): `docs/PROCESOS.md`.

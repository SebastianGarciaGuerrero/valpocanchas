# Roadmap de ValpoCanchas después de la demo

El alcance del informe termina con la demo del 7 de diciembre de 2026 (`docs/PLAN.md`). Este documento ordena el trabajo siguiente. Parte de tres fuentes: la lista "Fuera por ahora" del plan, los pendientes de `docs/REVISION_UX.md` y lo que muestre el piloto (encuesta y métricas de `docs/PRUEBAS.md`). Las fechas son una propuesta: ajústalas con los resultados del piloto.

## Fase 1: uso real en Valparaíso (diciembre 2026 a febrero 2027)

Objetivo: de 3 a 5 recintos reciben reservas reales durante el verano.

| Qué | Por qué | Esfuerzo |
|---|---|---|
| Aviso al dueño de cada solicitud nueva: primero por correo (Brevo ya está en `docs/PRODUCCION.md`), después notificación push | Hoy el dueño solo se entera si tiene el panel abierto. Una solicitud sin respuesta es un jugador perdido. | Bajo (correo), medio (push) |
| Aviso al jugador cuando el recinto confirma o rechaza (push con `expo-notifications`) | Hoy el jugador tiene que abrir "Mis reservas" para saberlo. | Medio |
| Vencimiento de solicitudes sin respuesta | Hoy quedan "pendientes" para siempre (`REVISION_UX.md`, n.º 15). | Bajo |
| Decidir la regla de cancelación de una solicitud pendiente | Hoy no se puede cancelar dentro de las 48 h, aunque el recinto aún no la confirma (n.º 16). | Bajo |
| Borrar la cuenta desde la app y desde una página web, y una política de privacidad | Google Play lo exige a toda app donde se crean cuentas. La Ley 21.719 de datos personales empieza a regir el 15 de octubre de 2027 (la postergó la Ley 21.855). | Medio |
| Completar la planilla de complejos privados | `datos/fuentes/privados_*.csv` solo tienen los encabezados. Los privados son los que más pueden activar reservas. | Bajo (trabajo de terreno) |
| Publicar en Google Play | Instalar un APK suelto asusta a los usuarios. La cuenta de desarrollador es un pago único de US$25. | Bajo |

## Fase 2: crecer (marzo a junio de 2027)

| Qué | Por qué |
|---|---|
| Pagos en línea con Webpay Plus (Transbank), Mercado Pago o Flow, como abono para asegurar la hora | Baja las inasistencias, que es lo que más le cuesta a un recinto. |
| App para iOS | Expo ya genera la app. La cuenta de Apple cuesta US$99 al año. |
| Encuesta después del partido dentro de la app y calificación del recinto | Hoy la encuesta es un Google Forms. |
| Partidos abiertos (buscar a los jugadores que faltan) y ligas | La nómina del IND tiene 454 organizaciones deportivas en Valparaíso; 163 declaran fútbol. |
| Más comunas del Gran Valparaíso: Viña del Mar, Quilpué y Villa Alemana | Los importadores del IND y de OpenStreetMap ya sirven: se cambia la comuna. |
| Datos de la Municipalidad | La base ya acepta la fuente `municipal`. Depende de la respuesta a la solicitud de transparencia. |

## Fase 3: que se sostenga

- **Costos al salir del plan gratis.** Supabase Pro (US$25 al mes) evita la pausa por inactividad y da respaldos diarios. El plan Hobby de Vercel es solo para uso no comercial: si ValpoCanchas cobra, el panel pasa al plan Pro.
- **Ingresos posibles.** Suscripción mensual del dueño o comisión por reserva pagada en línea. Validarlo primero con los dueños del piloto.
- **Modo sin conexión.** El catastro y el mapa guardados en el teléfono, para los cerros con mala señal.
- **Mapa.** Si Google Maps empieza a cobrar, pasar a MapLibre + OpenStreetMap. El catastro no depende del proveedor del mapa.

## Cómo decidir el orden

1. Después del piloto, lee la sección D de la encuesta ("¿Qué le agregarías a la app?") y el registro de errores de `docs/PRUEBAS.md`.
2. Mira tres cifras de `supabase/consultas/metricas_piloto.sql`: solicitudes por semana, tiempo de respuesta del dueño y recintos activos.
3. Si el dueño tarda en responder, los avisos de la Fase 1 van primero. Si hay pocas solicitudes, van primero la planilla de privados y Google Play.

## Para la diapositiva de cierre (trabajo futuro)

- **Corto plazo:** avisos al dueño y al jugador, más recintos privados activos y la app en Google Play.
- **Mediano plazo:** pagos en línea con abono, iOS y más comunas del Gran Valparaíso.
- **Largo plazo:** partidos abiertos y ligas para los 454 clubes de la comuna.

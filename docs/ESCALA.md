# Escala: qué aguanta ValpoCanchas y qué necesita para la muni y la región

Medición del 27 de diciembre de 2026. **No se midió contra Supabase**: se usó una base local con las mismas migraciones, la misma API que usa Supabase (PostgREST) y datos inventados. La base y la API corrieron en 2 núcleos de CPU.

## 1. Resultado

| Escenario | Datos de prueba | Antes | Ahora |
|---|---|---|---|
| Muni | 150 recintos (40 con reservas), 8.000 cuentas, 212.000 reservas | 29 consultas/s, 5% sobre 5,4 s | 693 consultas/s, 5% sobre 0,14 s |
| Región | 3.000 recintos (300 con reservas), 60.000 cuentas, 1,6 millones de reservas (un año) | 14 consultas/s y errores por tiempo agotado | 286 a 301 consultas/s, 5% sobre 0,39 s, sin errores |

Es una mezcla con 40 consultas a la vez: 60% ver horarios, 12% abrir el mapa, 12% "Mis reservas", 6% reservar y 10% panel del dueño.

Para traducirlo a personas: si cada una hace una consulta cada 10 segundos, 286 por segundo son unas 2.800 personas usando la app al mismo tiempo. Es una estimación. Las máquinas chicas de Supabase tienen CPU compartida y rinden menos que la de esta prueba, así que cuenta con un tercio (cerca de 900) hasta medir en un proyecto de Supabase aparte.

La doble reserva sigue siendo imposible con carga: la impide la base, no la app.

## 2. Qué se corrigió

| Problema | Qué pasaba | Corrección |
|---|---|---|
| Permisos calculados fila por fila | El inicio del panel de un dueño tardaba 0,5 s con datos de la muni y 3,8 s con los de la región. Se repite cada minuto y con cada reserva, así que unos pocos dueños conectados frenaban la app de todos. | La base calcula una vez por consulta qué canchas administra la persona. Ahora demora 7 ms y 12 ms. Migración `20261227120000_politicas_rapidas.sql`. |
| Catastro cortado en 1.000 recintos | Supabase entrega como máximo 1.000 filas por consulta y no avisa. Con 3.000 recintos, 2.000 no salían en el mapa ni en el panel. | La app y el panel leen de a 1.000 hasta el final (`lib/paginas.ts`). |

Se comparó lo que ve cada tipo de cuenta (sin sesión, jugador, dueño y administración general) con las políticas antiguas y las nuevas: es exactamente lo mismo.

## 3. Lo que no se arregla con código

Estos límites son de los planes. Llegan antes que los de la base.

| Límite | Hoy (gratis) | Qué hacer |
|---|---|---|
| Personas con la pantalla de reservar, "Mis reservas" o el panel abiertos a la vez (tiempo real) | 200. A la 201 no se le actualiza sola la pantalla; reservar sigue funcionando. | Supabase Pro: 500 incluidas y US$10 por cada 1.000 más. |
| Respaldos | No hay. Si se borra algo, no vuelve. | Pro: diarios, 7 días. |
| Pausa | El proyecto se detiene tras una semana sin uso. | Pro no pausa. |
| Tamaño de la base | 500 MB. Un año de la región ocupa cerca de 690 MB. | Pro: 8 GB. |
| Cuentas nuevas por hora, si "Confirm email" está activo | 30, aunque el SMTP sea propio. | Súbelo antes de un lanzamiento: "Authentication", "Rate Limits". |
| Correos al día | 300 en Brevo gratis. | Plan pagado de Brevo, desde US$9 al mes por 5.000. |
| Ingresos desde una misma dirección IP | 150 cada 5 minutos. Un wifi municipal o una red celular comparten IP entre muchas personas. | Súbelo en la misma pantalla. |

## 4. Costo mensual

Precios de lista en dólares, sin impuestos, revisados el 27 de diciembre de 2026. En pesos, a $1.035 por dólar (observado del 1 de diciembre).

| | Muni | Región |
|---|---|---|
| Supabase Pro | US$25 | US$25 |
| Servidor de la base | Small, 2 GB: US$15 | Large, 8 GB y 2 núcleos dedicados: US$110 |
| Crédito incluido en Pro | −US$10 | −US$10 |
| Volver la base a cualquier minuto de los últimos 7 días (PITR) | No | US$100 |
| Vercel Pro (panel) | US$20 | US$20 |
| Brevo | Gratis | desde US$9 |
| **Total** | **US$50 (unos $52.000)** | **desde US$254 (unos $263.000)** |

- La región puede partir con el servidor Medium (US$60 en vez de US$110) y subir cuando la CPU pase de 60% en las horas punta. Cambiar de tamaño reinicia la base: hazlo de madrugada.
- El plan gratis de Vercel es para uso personal, no comercial (`docs/ROADMAP.md`). Confirma con la muni quién contrata y paga las cuentas.

Fuentes: [precios de Supabase](https://supabase.com/pricing.md), [servidores](https://supabase.com/docs/guides/platform/compute-and-disk), [límites de tiempo real](https://supabase.com/docs/guides/realtime/limits.md), [límites de inicio de sesión](https://supabase.com/docs/guides/auth/rate-limits.md), [paso a producción](https://supabase.com/docs/guides/deployment/going-into-prod), [Vercel Pro](https://vercel.com/docs/plans/pro-plan), [Brevo](https://help.brevo.com/hc/en-us/articles/208589409), [dólar](https://www.surviajes.cl/noticias/dolar-observado-1035-pesos-1-diciembre-2026-11-por-ciento-mas-caro-que-hace-un-ano-cuanto-cuesta-viajar-en-verano).

## 5. Qué falta para la región

1. **Un administrador por comuna.** Hoy hay dueños de un recinto y una administración general que ve todo. Cada muni necesita administrar solo su comuna.
2. **Comuna en la app.** La base guarda la comuna de cada recinto, pero la app no la muestra, no filtra por ella y el mapa abre siempre en Valparaíso.
3. **Catastro más liviano.** Abrir el mapa es ahora lo más caro: 55 lecturas de 1.000 recintos por segundo. Con 3.000 recintos son unas 18 aperturas por segundo. Conviene guardar el catastro en el teléfono y pedir solo lo que cambió.
4. **Tiempo real por Broadcast.** Supabase lo recomienda sobre el método actual cuando la app crece. Con el volumen esperado de la región todavía no hace falta.
5. **Medir en Supabase.** Repetir la medición en un proyecto de Supabase aparte y desechable, nunca en producción.

## 6. Repetir la medición

```bash
POSTGREST=./postgrest ./supabase/carga/medir.sh muni
POSTGREST=./postgrest ./supabase/carga/medir.sh region
```

Usa solo una base local y crea una base `valpo_carga_...` desechable. Los requisitos están al inicio del archivo. Hazlo antes de unir un cambio de políticas RLS o de consultas del panel.

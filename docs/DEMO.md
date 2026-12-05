# Demo y presentación: lunes 7 de diciembre de 2026

Guion de la demo, video de respaldo y lista del día. Redacción con reglas ASD-STE100 en español (ver `docs/PROCESOS.md`, sección 1).

## 1. Estructura de la presentación

Ajusta los minutos al tiempo que te da la comisión.

| Minuto | Diapositiva o acción | Qué muestras |
|---|---|---|
| 0 a 2 | Problema | Reservar una cancha en Valparaíso hoy: WhatsApp, llamadas, sin información pública. 454 organizaciones deportivas inscritas (163 de fútbol). |
| 2 a 4 | Solución y alcance | Catastro georreferenciado + reservas en los recintos que su dueño activa. RF-01 a RF-05. Qué quedó fuera (pagos, notificaciones push, iOS). |
| 4 a 6 | Arquitectura | Diagrama de `docs/PROCESOS.md`, sección 5. Idea central: la base decide; la app y el panel solo muestran. |
| 6 a 14 | Demo en vivo | Guion de la sección 2. |
| 14 a 17 | Pruebas y resultados | CP-001, CP-002, RNF-01, puntaje SUS, cifras del piloto (`docs/PRUEBAS.md`, sección 6). |
| 17 a 19 | Cierre | Qué aprendiste, trabajo futuro (`docs/ROADMAP.md`, última sección), uso real del dueño. |

Cifras para las diapositivas (completa las del piloto el viernes 4):

| Cifra | Valor | Fuente |
|---|---|---|
| Recintos en el catastro | 51 (6 IND + 45 OpenStreetMap) + planilla | `metricas_piloto.sql`, bloque 1 |
| Canchas | 62 + planilla | `metricas_piloto.sql`, bloque 2 |
| Verificaciones automáticas | 55 + CP-002 | GitHub Actions |
| Latencia del tiempo real | 1,6 s (semana 3) y la medida del piloto | `docs/PRUEBAS.md`, CP-001 |
| Carga del mapa en 4G | | `docs/PRUEBAS.md`, P-03 |
| Puntaje SUS | | `docs/PRUEBAS.md`, sección 4 |
| Jugadores y solicitudes del piloto | | `metricas_piloto.sql`, bloque 6 |

## 2. Guion de la demo en vivo (8 minutos)

Personas: tú con el celular A (jugador) y el computador con el panel (dueño). Una persona de apoyo con el celular B para CP-002.

Antes de empezar, proyecta el panel y la pantalla del celular A (con la app "Duplicar pantalla" del Xiaomi o un cable).

### Escena 1. Mapa y catastro (1,5 min). RF-02, RNF-01, RNF-02

1. Abre la app desde cero. Di en voz alta: "El mapa abre en Valparaíso sin esperar el GPS".
2. Muestra los pines agrupados. Acerca el mapa para separarlos.
3. Explica la diferencia: pin relleno = recibe reservas; pin hueco = catastro.
4. Abre un recinto del catastro. Muestra el contacto y la fuente (IND u OpenStreetMap).
5. Usa un filtro: "Reserva en la app" o "Techada".

### Escena 2. Reserva (2 min). RF-01, RF-03, CP-001

1. Abre el recinto activo. Muestra la foto, las canchas y los precios.
2. Toca "Reservar una hora". Elige la cancha, mañana y un bloque libre.
3. Toca "Solicitar reserva". Ingresa con la cuenta de demo.
4. Muestra "Solicitud enviada".
5. Gira hacia el panel. Muestra que la solicitud apareció sola en el calendario.
6. Confirma la solicitud en el panel.
7. En la app, abre "Mis reservas". Muestra "Confirmada". RF-05.

### Escena 3. Doble reserva (1,5 min). CP-002

1. Tú y la persona de apoyo eligen el mismo bloque libre.
2. Cuenta "3, 2, 1, ya". Los dos tocan "Solicitar reserva".
3. Muestra los dos mensajes: uno gana, el otro ve el aviso.
4. Di en voz alta: "La base impide la doble reserva con una restricción de exclusión. No depende de la app".

### Escena 4. Panel del dueño (2 min). RF-03, RF-04

1. Muestra la grilla semanal y las métricas de la semana (ocupación, ingresos estimados).
2. Crea una hora fija: escribe "Wanderers" y elige un club de la lista.
3. Bloquea un bloque con el motivo "Mantención".
4. En la app, muestra que esos bloques aparecen ocupados.
5. Abre "Configuración del recinto". Muestra canchas, precios y horario.

### Escena 5. Administración general (1 min). RF-04

1. Ingresa con la cuenta de administración general.
2. Muestra el catastro con búsqueda.
3. Abre un recinto y muestra dónde se activa con el correo del dueño. No actives nada en vivo.

## 3. Video de respaldo (viernes 4 o sábado 5)

Si la señal 4G de la sala falla, muestras el video. Grábalo con el mismo guion de la sección 2.

1. En el Xiaomi 11T, activa la grabación de pantalla del sistema.
2. En el computador, graba el panel con OBS Studio o con la Barra de juegos de Windows (Win + G).
3. Haz el guion completo una vez sin cortes.
4. Une los dos videos lado a lado (por ejemplo, con Clipchamp o CapCut).
5. Guarda el video en el computador y en un pendrive. No dependas de internet para abrirlo.

## 4. Cuentas de demo

Crea estas cuentas en producción el viernes 4. Usa datos de prueba anonimizados.

| Cuenta | Rol | Uso |
|---|---|---|
| Tu correo | `superadmin` | Escena 5 |
| Cuenta del dueño real (o una cuenta "Dueño Demo" con su permiso) | `admin_recinto` | Escena 4 |
| `jugador.demo.a@...` | `jugador` | Celular A |
| `jugador.demo.b@...` | `jugador` | Celular B |

ADVERTENCIA: El jugador demo no debe tener 3 reservas futuras. El límite es 3. Antes de la demo, cancela las reservas de prueba o usa bloques de días distintos.

## 5. Lista del día anterior (domingo 6)

- [ ] Abre el proyecto de producción en Supabase y comprueba que responde.
- [ ] La tarea "Mantener Supabase activo" está verde en GitHub.
- [ ] Carga los dos celulares al 100 %. Lleva cargador.
- [ ] Comprueba el saldo de datos móviles 4G de los dos celulares.
- [ ] Ingresa con las cuentas de demo en los dos celulares.
- [ ] Abre el panel en el navegador e ingresa como dueño. Deja otra pestaña como administración general.
- [ ] Elige los bloques que vas a usar en la demo. Comprueba que están libres.
- [ ] Copia la presentación, el video de respaldo y el APK en un pendrive.
- [ ] Ensaya el guion completo dos veces con cronómetro.

## 6. Si algo falla en vivo

| Falla | Qué haces |
|---|---|
| No hay internet en la sala | Muestra el video de respaldo. |
| La app no abre | Usa el celular B. |
| Supabase no responde | Muestra el video de respaldo. Explica la tarea diaria que mantiene la base activa. |
| El bloque elegido ya está ocupado | Elige otro bloque libre. La pantalla muestra solo los libres como elegibles. |
| Un jugador demo llegó al límite de 3 reservas | Usa la cuenta del celular B o cancela una reserva con más de 48 h. |

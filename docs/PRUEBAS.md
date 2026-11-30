# Pruebas reales: lunes 30 de noviembre a miércoles 2 de diciembre

Procedimiento de las pruebas con dispositivos reales, con el dueño real y con 10 jugadores.
Redacción con reglas ASD-STE100 en español (ver `docs/PROCESOS.md`, sección 1).

Las pruebas automáticas ya pasan en cada push (`.github/workflows/pruebas-bd.yml`). Estas pruebas comprueban lo mismo en celulares reales, con personas reales.

## 1. Preparación (domingo 29)

Necesitas:

- La base de producción lista (`docs/PRODUCCION.md`, secciones A a E).
- El APK de prueba instalado en 2 celulares Android: el Xiaomi 11T (celular A) y otro celular (celular B).
- Un computador con el panel abierto en la URL de Vercel.
- Un recinto real activado, con al menos 1 cancha, precio y horario de atención.
- Este documento impreso o abierto en otro dispositivo, para anotar resultados.

ADVERTENCIA: En los informes y en la presentación, no uses nombres, correos ni teléfonos de los jugadores. Usa "Jugador 1" a "Jugador 10". El dueño decide si su recinto aparece con su nombre.

NOTA: Si un jugador tiene iPhone, la app no funciona en su celular (iOS está fuera del alcance). Pídele que use el celular B.

## 2. Pruebas de funcionamiento

Anota en cada prueba: fecha, hora, resultado (OK o FALLA) y observaciones.

### P-01. Activar el recinto real (RF-04)

1. Pide al dueño que se registre en el panel con su correo.
2. Ingresa al panel con tu cuenta de administración general.
3. Busca el recinto en el catastro y ábrelo.
4. Comprueba que el recinto tiene ubicación. Si no tiene, pega las coordenadas "latitud, longitud" de Google Maps.
5. Escribe el correo del dueño y toca "Activar recinto".

Resultado esperado: el recinto pasa a "activo". El dueño ve su recinto al ingresar al panel.

### P-02. Configurar el recinto (RF-04)

1. El dueño ingresa al panel.
2. El dueño sube una foto del recinto.
3. El dueño revisa las canchas: tipo, superficie, techada, iluminación, precio y duración del bloque.
4. El dueño escribe el horario de atención de cada día.

Resultado esperado: en la app, la ficha del recinto muestra la foto, las canchas y los precios con formato `$25.000`.

### P-03. Carga del mapa en 4G (RNF-01)

1. En el celular A, apaga el wifi. Deja solo los datos móviles 4G.
2. Cierra la app por completo.
3. Prepara un cronómetro.
4. Toca el ícono de la app y parte el cronómetro.
5. Detén el cronómetro cuando veas los pines en el mapa.
6. Anota el tiempo.
7. Haz los pasos 2 a 6 cinco veces.

Resultado esperado: el promedio de las 5 mediciones es menor que 3 s.

| Medición | 1 | 2 | 3 | 4 | 5 | Promedio |
|---|---|---|---|---|---|---|
| Tiempo (s) | | | | | | |

### P-04. Modo oscuro y accesibilidad (RNF-02)

1. En el celular A, activa el modo oscuro del sistema.
2. Abre la app. Comprueba que el mapa y las pantallas cambian a colores oscuros.
3. Comprueba que los pines de recintos con reserva (relleno) y de catastro (hueco) se distinguen por la forma.
4. Desactiva el modo oscuro. Comprueba que la app vuelve a colores claros.

### CP-001. Reserva exitosa

Personas: un jugador con el celular A y el dueño en el panel.

1. El dueño abre el calendario de la cancha en el panel.
2. El jugador abre la app y elige el recinto activo.
3. El jugador elige la cancha, el día de mañana y un bloque libre.
4. El jugador toca "Solicitar reserva".
5. Si la app pide ingresar, el jugador ingresa. Comprueba que la app vuelve a la reserva.
6. El jugador ve "Solicitud enviada".
7. Mide el tiempo hasta que la solicitud aparece en el calendario del dueño, sin recargar la página.
8. El dueño toca la solicitud y la confirma.
9. El jugador abre "Mis reservas". Comprueba que la reserva dice "Confirmada", sin recargar.

Resultado esperado: la solicitud llega al panel en menos de 5 s. La reserva queda confirmada. El bloque aparece ocupado para los demás jugadores.

### CP-002. Doble reserva simultánea

Personas: dos jugadores, uno con el celular A y otro con el celular B. Cada uno con su propia cuenta.

1. Los dos jugadores abren el mismo recinto, la misma cancha y el mismo día.
2. Los dos eligen el mismo bloque libre. Ninguno toca "Solicitar reserva" todavía.
3. Cuenta en voz alta: "3, 2, 1, ya".
4. En "ya", los dos tocan "Solicitar reserva" al mismo tiempo.
5. Anota qué mensaje ve cada jugador.
6. En el panel, comprueba cuántas solicitudes hay en ese bloque.
7. Haz los pasos 1 a 6 tres veces, con bloques distintos.

Resultado esperado en cada intento:

- Un jugador ve "Solicitud enviada".
- El otro jugador ve "Lo sentimos, alguien ganó esta hora" o "Ese horario no está disponible".
- El panel muestra 1 sola solicitud en el bloque.

NOTA: El mensaje del segundo jugador depende de cuándo llega su toque. Si llega mientras la base guarda la primera solicitud, ve "alguien ganó esta hora". Si llega después, ve "no está disponible". Los dos mensajes son correctos: en los dos casos la base impide la doble reserva.

### P-05. Cancelar con 48 horas (RF-03)

1. El jugador pide una reserva para mañana. El dueño la confirma.
2. El jugador pide una reserva para dentro de 3 días.
3. En "Mis reservas", el jugador toca "Cancelar" en la reserva de mañana.
4. Comprueba que la app muestra "Solo puedes cancelar con 48 horas de anticipación". La reserva sigue vigente.
5. El jugador toca "Cancelar" en la reserva de dentro de 3 días.
6. Comprueba que la reserva dice "Cancelada" y que el bloque vuelve a estar libre.

### P-06. Horas fijas y bloqueos (RF-03)

1. En el calendario, el dueño abre "Horas fijas".
2. El dueño escribe parte del nombre de un club, por ejemplo "Wanderers". Comprueba que el panel sugiere clubes de Valparaíso.
3. El dueño elige el club, el día, la hora y 4 semanas de vigencia. Toca "Crear hora fija".
4. Comprueba que el calendario muestra la hora ocupada en las 4 semanas.
5. El dueño toca un bloque libre, escribe "Mantención" y lo bloquea.
6. En la app, comprueba que esos bloques aparecen ocupados.

### P-07. Mis reservas, futuras y pasadas (RF-05)

1. El lunes 30, el jugador pide una reserva para ese mismo día, 2 horas más tarde. El dueño la confirma.
2. El martes 1, el jugador abre "Mis reservas".
3. Comprueba que la reserva del lunes aparece en "Anteriores".

## 3. Sesión con 10 jugadores

Duración: 20 minutos por jugador. Puedes hacer 2 o 3 jugadores a la vez, cada uno con su celular.

1. Explica el objetivo: "Probamos la app, no a ti. Si algo no se entiende, es un error de la app".
2. Entrega el celular con la app abierta en el mapa.
3. Lee cada tarea en voz alta. No ayudes durante la tarea.
4. Anota el tiempo de cada tarea y si el jugador la termina sin ayuda.
5. Al final, pide al jugador que responda la encuesta (sección 4).

| Tarea | Texto que lees |
|---|---|
| T1 | "Busca una cancha de baby fútbol techada cerca de ti". |
| T2 | "Crea tu cuenta". |
| T3 | "Pide una reserva para el sábado a las 19:00 en el recinto activo". |
| T4 | "Revisa si el dueño ya respondió tu reserva". |
| T5 | "Cancela esa reserva". |

| Jugador | T1 (s) | T2 (s) | T3 (s) | T4 (s) | T5 (s) | Tareas sin ayuda (de 5) | Observaciones |
|---|---|---|---|---|---|---|---|
| Jugador 1 | | | | | | | |
| Jugador 2 | | | | | | | |
| Jugador 3 | | | | | | | |
| Jugador 4 | | | | | | | |
| Jugador 5 | | | | | | | |
| Jugador 6 | | | | | | | |
| Jugador 7 | | | | | | | |
| Jugador 8 | | | | | | | |
| Jugador 9 | | | | | | | |
| Jugador 10 | | | | | | | |

### Entrevista con el dueño (15 minutos)

1. ¿Cómo recibes hoy las reservas (WhatsApp, llamada, en persona)?
2. ¿Cuántas reservas recibes en una semana normal?
3. ¿El calendario del panel te muestra lo que necesitas? ¿Qué falta?
4. ¿Aprobar cada solicitud te sirve, o prefieres que se confirmen solas?
5. ¿Usarías ValpoCanchas después del proyecto? ¿Por qué?

## 4. Encuesta en Google Forms

Crea el formulario en https://forms.google.com con estas secciones. No pidas nombre ni correo: la encuesta es anónima. Desactiva "Recopilar direcciones de correo".

### Sección A. Perfil

1. Edad: menos de 18, 18 a 25, 26 a 35, 36 a 50, más de 50.
2. ¿Cada cuánto juegas fútbol o baby fútbol? Varias veces por semana, una vez por semana, una vez al mes, menos.
3. ¿Cómo reservas una cancha hoy? WhatsApp, llamada, en persona, otra app, no reservo.

### Sección B. Facilidad de uso (escala SUS)

Escala de 1 a 5 (1 = muy en desacuerdo, 5 = muy de acuerdo).

1. Creo que me gustaría usar esta app con frecuencia.
2. Encontré la app innecesariamente compleja.
3. Pensé que la app era fácil de usar.
4. Creo que necesitaría ayuda de otra persona para usar esta app.
5. Encontré que las funciones de la app estaban bien integradas.
6. Pensé que la app tenía demasiadas inconsistencias.
7. Creo que la mayoría de las personas aprendería a usar esta app muy rápido.
8. Encontré la app muy engorrosa de usar.
9. Me sentí muy seguro usando la app.
10. Necesité aprender muchas cosas antes de poder usar la app.

Cálculo del puntaje SUS de cada persona:

1. En las preguntas impares (1, 3, 5, 7, 9), resta 1 a la respuesta.
2. En las preguntas pares (2, 4, 6, 8, 10), resta la respuesta a 5.
3. Suma los 10 resultados.
4. Multiplica la suma por 2,5. El puntaje va de 0 a 100.

Un promedio mayor que 68 indica una usabilidad sobre el promedio.

En Google Sheets, con las respuestas en las columnas B a K, usa esta fórmula en la columna L:

```
=2,5*((B2-1)+(5-C2)+(D2-1)+(5-E2)+(F2-1)+(5-G2)+(H2-1)+(5-I2)+(J2-1)+(5-K2))
```

### Sección C. Utilidad

1. ¿Encontraste la cancha que buscabas? Sí, no, más o menos.
2. ¿Prefieres reservar con la app o como lo haces hoy? App, como hoy, me da igual.
3. ¿Recomendarías la app a tu equipo? Escala de 0 a 10.

### Sección D. Comentarios

1. ¿Qué fue lo más difícil?
2. ¿Qué le agregarías a la app?

## 5. Registro de errores

Anota cada error aquí. Después, haz commit de este archivo para que Claude corrija los errores en orden de gravedad.

Gravedad: **Alta** impide reservar o expone datos. **Media** confunde, pero la tarea se termina. **Baja** es un detalle visual.

| N.º | Fecha | Dispositivo | Pantalla | Qué hiciste | Qué pasó | Qué esperabas | Gravedad | Estado |
|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | |

## 6. Resumen para la presentación

Al terminar las pruebas, ejecuta `supabase/consultas/metricas_piloto.sql` en el proyecto de producción. Copia los resultados aquí.

| Cifra | Valor |
|---|---|
| Jugadores en la prueba | |
| Solicitudes de reserva | |
| Mediana del tiempo de respuesta del dueño | |
| CP-001 (con celulares) | |
| CP-002 (3 intentos con celulares) | |
| Promedio de carga del mapa en 4G (RNF-01) | |
| Puntaje SUS promedio | |
| Tareas terminadas sin ayuda | de 50 |
| Errores encontrados / corregidos | |

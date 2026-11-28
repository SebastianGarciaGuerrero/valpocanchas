# ValpoCanchas: procesos y avance

Estado al sábado 28 de noviembre de 2026. Defensa: lunes 7 de diciembre de 2026.

Este documento explica qué hace el sistema, cómo funciona cada proceso y qué falta.
Los procedimientos paso a paso están en otros documentos:

- `docs/PRODUCCION.md`: crear la base de producción, publicar el panel y generar el APK.
- `docs/PRUEBAS.md`: pruebas con dos celulares (CP-001 y CP-002) y prueba con jugadores reales.
- `docs/DEMO.md`: guion de la demo del 7 de diciembre.

## 1. Reglas de redacción (ASD-STE100 en español)

ASD-STE100 es una norma de redacción técnica simplificada. La norma es para inglés.
Este documento usa sus reglas principales en español:

| Regla | Aplicación |
|---|---|
| Un término para un concepto | Usamos solo las palabras del glosario (sección 2). |
| Frases cortas | Máximo 20 palabras en un paso. Máximo 25 palabras en una descripción. |
| Una instrucción por paso | Cada paso tiene una sola acción. |
| Voz activa | El sujeto hace la acción: "La base rechaza la reserva". |
| Imperativo en los pasos | "Abre", "Escribe", "Toca". |
| Condición primero | "Si el bloque está ocupado, elige otro bloque". |
| Avisos antes del paso | ADVERTENCIA: riesgo de perder datos o de exponer datos. PRECAUCIÓN: riesgo de dañar el sistema. NOTA: información útil. |
| Párrafos cortos | Máximo 6 frases por párrafo. |

## 2. Glosario

| Término | Significado |
|---|---|
| Recinto | Lugar con una o más canchas. Ejemplo: Estadio Playa Ancha. |
| Cancha | Superficie de juego dentro de un recinto. Tiene tipo, superficie y precio por hora. |
| Catastro | Lista de todos los recintos de Valparaíso que conocemos. |
| Bloque | Período de juego de una cancha: 60, 90 o 120 minutos. La base calcula los bloques. |
| Solicitud | Reserva en estado `pendiente`. Espera la respuesta del dueño. |
| Reserva | Bloque tomado por un jugador. Estados: `pendiente`, `confirmada`, `rechazada`, `cancelada`. |
| Hora fija | Reserva semanal de un equipo. El sistema crea una reserva confirmada por semana. |
| Bloqueo | Período que el dueño cierra (mantención, evento). |
| Jugador | Persona que usa la app móvil para reservar. |
| Dueño | Persona que administra un recinto activo. Rol `admin_recinto`. Usa el panel web. |
| Administración general | Persona que administra el catastro completo. Rol `superadmin`. |
| Activar | Pasar un recinto de `catastro` a `activo` y asignarle un dueño. |
| Base | La base de datos PostgreSQL en Supabase. Es la fuente de verdad. |
| RPC | Función de la base que la app o el panel llaman. Ejemplo: `solicitar_reserva`. |
| Hint | Código de error estable que levanta una RPC. Ejemplo: `HORARIO_OCUPADO`. |
| Panel | Sitio web para dueños y administración general (`admin/`). |
| App | Aplicación Android para jugadores (`movil/`). |

## 3. Avance por semana

| Semana | Fechas | Entregable | Estado |
|---|---|---|---|
| 1 | 9 al 15 nov | Inicio de sesión y catastro en la base | Hecho. Falta la planilla de complejos privados (el importador ya existe). |
| 2 | 16 al 22 nov | Mapa y ficha del recinto | Hecho en código. Falta probar en el celular y el primer APK. |
| 3 | 23 al 29 nov | Reservas de punta a punta | Hecho en código. Falta activar un recinto real y probar en el celular. |
| 4 | 30 nov al 6 dic | Pruebas reales y presentación | Preparada (este documento). Ejecución desde el sábado 28. |

Cifras actuales del sistema:

- 51 recintos en el catastro: 6 del IND y 45 de OpenStreetMap. 62 canchas.
- 454 organizaciones deportivas de Valparaíso. 163 declaran fútbol, baby fútbol o futsal.
- 55 verificaciones automáticas de reglas en la base, más la prueba de concurrencia CP-002.
- 1,6 s entre un cambio del dueño y el cambio en la pantalla del jugador (medido en la semana 3).

```mermaid
gantt
    title Semana final
    dateFormat YYYY-MM-DD
    axisFormat %a %d
    section Producción
    Base de producción, panel en Vercel, APK de prueba :crit, p1, 2026-11-28, 2d
    section Pruebas reales
    Dueño real y 10 jugadores, CP-001 y CP-002     :p2, 2026-11-30, 3d
    Corregir errores                                :p3, 2026-11-30, 4d
    section Cierre
    Congelar funcionalidades y APK final 1.0.0      :milestone, crit, p4, 2026-12-03, 0d
    Presentación, video de respaldo, ensayo         :p5, 2026-12-04, 2d
    Holgura                                         :p6, 2026-12-06, 1d
    Defensa                                         :milestone, crit, p7, 2026-12-07, 0d
```

## 4. Trazabilidad de requisitos

| Requisito | Dónde está | Cómo se prueba | Estado |
|---|---|---|---|
| RF-01 Registro e inicio de sesión | `movil/src/app/ingresar.tsx`, `registro.tsx`, `recuperar.tsx`; `admin/src/paginas/Ingresar.tsx`, `Registro.tsx` | Prueba manual en el celular y en el navegador. La base crea el perfil (prueba automática). | Código listo |
| RF-02 Mapa del catastro con pines agrupados | `movil/src/componentes/MapaRecintos.tsx` | Prueba manual en el celular. | Código listo |
| RF-03 Reserva por bloques, aprobación, cancelación con 48 h, horas fijas y bloqueos | RPC en `supabase/migrations/`; `movil/src/app/reservar/[recinto].tsx`; `admin/src/paginas/Calendario.tsx` | `supabase/tests/reglas_reserva.test.sql` en cada push. | Código listo y probado |
| RF-04 El dueño edita recinto, canchas, precios y horario. La administración general crea y activa recintos | `admin/src/paginas/RecintoConfig.tsx`, `RecintoNuevo.tsx`, `Inicio.tsx` | Pruebas automáticas de permisos. Prueba manual con la cuenta `superadmin`. | Código listo. Falta la prueba manual con `superadmin`. |
| RF-05 Mis reservas, futuras y pasadas | `movil/src/app/reservas.tsx` | Prueba manual en el celular. | Código listo |
| RNF-01 El mapa carga en menos de 3 s en 4G | El mapa abre en Valparaíso sin esperar el GPS. Una sola consulta trae el catastro. | Medir con cronómetro en 4G (`docs/PRUEBAS.md`, prueba P-03). | Falta medir en el celular |
| RNF-02 Mobile First y modo oscuro | `movil/src/tema.ts`, `estiloMapaOscuro.ts` | Prueba manual con el modo oscuro del celular. | Código listo |
| RNF-03 | Copiar aquí el texto del informe. | | Por completar |
| CP-001 Reserva exitosa | Ver RF-03 | Automática y con dos celulares (`docs/PRUEBAS.md`). | Automática OK. Falta con celulares. |
| CP-002 Doble reserva simultánea | Restricción `reservas_sin_traslape` | `supabase/tests/cp002_concurrencia.sh` en cada push, y con dos celulares. | Automática OK. Falta con celulares. |

## 5. Arquitectura

El sistema tiene tres partes. La app y el panel no guardan reglas propias. La base valida todo.

```mermaid
flowchart LR
    subgraph JUG["Jugador"]
        APP["App Android<br/>Expo + React Native"]
    end
    subgraph DUE["Dueño y administración general"]
        PANEL["Panel web<br/>React + Vite en Vercel"]
    end
    subgraph SB["Supabase"]
        AUTH["Auth<br/>correo y contraseña"]
        API["API REST y RPC<br/>PostgREST"]
        RT["Realtime<br/>cambios en vivo"]
        BD[("PostgreSQL<br/>reglas, RLS,<br/>sin traslapes")]
        ST["Storage<br/>fotos de recintos"]
    end
    MAPS["Google Maps<br/>sin Map ID"]
    OSM["OpenStreetMap<br/>mapa del panel"]
    APP --> AUTH
    APP --> API
    RT -- "ocupacion y reservas" --> APP
    APP --> MAPS
    PANEL --> AUTH
    PANEL --> API
    PANEL --> ST
    RT -- reservas --> PANEL
    PANEL --> OSM
    API --> BD
    RT --> BD
```

Reglas de la arquitectura:

- Toda escritura en `reservas` pasa por una RPC. El cliente no escribe la tabla.
- Las políticas RLS deciden qué filas ve cada persona.
- La tabla `ocupacion` muestra los bloques tomados. No dice quién reservó.
- El rol de cada persona está en la base. El cliente no manda el rol.

## 6. Modelo de datos

```mermaid
erDiagram
    perfiles ||--o{ recintos : "administra (dueño)"
    recintos ||--o{ canchas : tiene
    recintos ||--o{ horarios_atencion : "abre (1 franja por día)"
    canchas ||--o{ reservas : recibe
    canchas ||--o{ horarios_fijos : tiene
    horarios_fijos ||--o{ reservas : "crea 1 por semana"
    perfiles ||--o{ reservas : pide
    reservas ||--o| ocupacion : "refleja si está viva"

    perfiles {
        uuid id PK
        text nombre_completo
        text telefono
        rol_usuario rol
    }
    recintos {
        bigint id PK
        text nombre
        estado_recinto estado
        uuid admin_id FK
        float latitud
        float longitud
        text fuente
        text fuente_ref
    }
    canchas {
        bigint id PK
        bigint recinto_id FK
        tipo_cancha tipo
        int precio_hora
        smallint duracion_bloque_min
        bool activa
    }
    horarios_atencion {
        bigint recinto_id PK
        smallint dia_semana PK
        time abre
        time cierra
    }
    reservas {
        bigint id PK
        bigint cancha_id FK
        uuid jugador_id FK
        tipo_reserva tipo
        estado_reserva estado
        timestamptz inicio
        timestamptz fin
    }
    horarios_fijos {
        bigint id PK
        bigint cancha_id FK
        text titular
        smallint dia_semana
        time hora_inicio
    }
    ocupacion {
        bigint reserva_id PK
        bigint cancha_id
        timestamptz inicio
        timestamptz fin
    }
```

## 7. Procesos

### P1. Cargar el catastro

Los scripts de `datos/` leen cada fuente y generan un archivo SQL. El SQL es idempotente: una segunda carga no duplica recintos.

```mermaid
flowchart LR
    IND["Catastro IND<br/>xlsx"] --> S1["importar_catastro.py"] --> Q1["catastro_ind.sql"]
    OSM["OpenStreetMap<br/>leisure=pitch"] --> S2["importar_osm.py"] --> Q2["catastro_osm.sql"]
    PL["Planilla de complejos<br/>privados_*.csv"] --> S3["importar_planilla.py"] --> Q3["catastro_manual.sql"]
    OD["Organizaciones OODD<br/>xlsx"] --> S4["importar_organizaciones.py"] --> Q4["admin/src/datos/clubes.ts"]
    Q1 & Q2 & Q3 --> AB["supabase/armar_base.py"] --> BC["base_completa.sql"]
```

1. `importar_osm.py` omite los recintos a menos de 200 m de un recinto del IND.
2. Cada recinto entra en estado `catastro`. Aparece en el mapa con su contacto. No recibe reservas.
3. Una nueva carga actualiza la ubicación y la dirección. No cambia lo que el equipo editó a mano.

### P2. Activar un recinto

La administración general activa un recinto con el correo del dueño. El panel no conoce los id de usuario.

```mermaid
stateDiagram-v2
    [*] --> catastro: importar o crear
    catastro --> activo: activar_recinto_por_correo (exige dueño y ubicación)
    activo --> catastro: cambiar_estado_recinto
    catastro --> oculto: cambiar_estado_recinto
    activo --> oculto: cambiar_estado_recinto
    oculto --> catastro: cambiar_estado_recinto
    oculto --> activo: cambiar_estado_recinto (si ya tiene dueño)
    note right of activo: Recibe reservas
    note right of oculto: No aparece. Equivale a borrar.
```

1. El dueño crea su cuenta en el panel o en la app.
2. La administración general abre el recinto en el panel.
3. La administración general escribe el correo del dueño y activa el recinto.
4. La base comprueba que el recinto tiene ubicación. Si no tiene, levanta `SIN_UBICACION`.
5. La base cambia el rol del dueño a `admin_recinto`.

### P3. Configurar el recinto

1. El dueño abre su recinto en el panel.
2. El dueño edita los datos, la foto, las canchas, los precios y el horario de atención.
3. La base acepta el cambio solo si la persona administra el recinto (RLS).
4. El panel reduce la foto a 1600 px y la sube a la carpeta del recinto en Storage.

### P4. Pedir una reserva (CP-001)

```mermaid
sequenceDiagram
    autonumber
    actor J as Jugador (app)
    participant B as Base (Supabase)
    actor D as Dueño (panel)
    J->>B: disponibilidad(cancha, fecha)
    B-->>J: bloques del día, libres y ocupados
    J->>B: solicitar_reserva(cancha, inicio)
    Note over B: Valida sesión, plazo de 30 días,<br/>bloque libre, máximo 3 reservas
    B-->>J: reserva pendiente
    B--)D: Realtime: reserva nueva
    B--)J: Realtime: ocupacion cambió
    D->>B: responder_reserva(id, confirmada)
    B-->>D: reserva confirmada
    B--)J: Realtime: Mis reservas cambió
```

1. El jugador elige un recinto en el mapa.
2. El jugador elige la cancha, el día y un bloque libre.
3. El jugador toca "Solicitar reserva".
4. Si el jugador no tiene sesión, la app pide ingresar y vuelve a la reserva.
5. La base guarda la solicitud en estado `pendiente`. El bloque queda ocupado.
6. El dueño ve la solicitud en el calendario y la confirma o la rechaza.

### P5. Estados de una reserva

```mermaid
stateDiagram-v2
    [*] --> pendiente: solicitar_reserva (jugador)
    [*] --> confirmada: crear_horario_fijo o bloquear_horario (dueño)
    pendiente --> confirmada: responder_reserva (dueño)
    pendiente --> rechazada: responder_reserva (dueño)
    pendiente --> cancelada: cancelar_reserva (jugador, 48 h antes)
    confirmada --> cancelada: cancelar_reserva (jugador, 48 h antes)
    confirmada --> cancelada: responder_reserva (dueño anula)
    confirmada --> cancelada: terminar_horario_fijo (semanas futuras)
    rechazada --> [*]
    cancelada --> [*]
    note right of pendiente: Ocupa el bloque. Gana quien pide primero.
    note right of cancelada: Libera el bloque.
```

Una reserva `pendiente` o `confirmada` ocupa el bloque. Una reserva `rechazada` o `cancelada` libera el bloque.

### P6. Impedir la doble reserva (CP-002)

La restricción `reservas_sin_traslape` impide dos reservas vivas en el mismo rango de la misma cancha. La app no decide esto. La base decide.

```mermaid
sequenceDiagram
    autonumber
    actor A as Jugador A
    actor C as Jugador B
    participant B as Base
    A->>B: solicitar_reserva(cancha, 20:00)
    Note over B: A toma el bloque.<br/>La transacción de A sigue abierta.
    C->>B: solicitar_reserva(cancha, 20:00)
    Note over B: B espera a que A termine.
    B-->>A: reserva pendiente
    B-->>C: error HORARIO_OCUPADO<br/>"Lo sentimos, alguien ganó esta hora"
    Note over B: Resultado: 1 reserva viva en el bloque
```

### P7. Cancelar una reserva

1. El jugador abre "Mis reservas".
2. El jugador toca "Cancelar" en una reserva futura.
3. Si faltan menos de 48 horas, la base levanta `FUERA_DE_PLAZO`. La reserva sigue vigente.
4. Si faltan 48 horas o más, la base cancela la reserva y libera el bloque.

### P8. Horas fijas y bloqueos

1. El dueño abre el calendario de una cancha.
2. El dueño escribe el equipo. El panel sugiere los 454 clubes de Valparaíso.
3. El dueño elige el día, la hora y la vigencia.
4. La base crea una reserva confirmada por semana. La base salta las fechas que ya pasaron.
5. Si una semana choca con otra reserva, la base no crea nada y levanta `HORARIO_OCUPADO`.

Para un bloqueo, el dueño toca un bloque libre y escribe el motivo. La base usa la misma regla de no traslape.

### P9. Tiempo real

1. La app escucha la tabla `ocupacion` de la cancha que el jugador mira.
2. Si la tabla cambia, la app pide otra vez `disponibilidad`.
3. "Mis reservas" y el calendario del panel escuchan la tabla `reservas`.
4. Realtime respeta RLS. Cada persona recibe solo las filas que puede leer.

### P10. Pruebas automáticas

```mermaid
flowchart LR
    P["git push"] --> GA["GitHub Actions<br/>pruebas-bd.yml"]
    GA --> M["Postgres 16 +<br/>simulación de Supabase +<br/>migraciones"]
    M --> T["reglas_reserva.test.sql<br/>55 verificaciones"]
    T --> C2["cp002_concurrencia.sh<br/>dos conexiones"]
    C2 --> CT["Cargar el catastro<br/>dos veces (idempotente)"]
    K["Todos los días 10:17"] --> MA["mantener-activo.yml<br/>consulta la base"]
```

NOTA: GitHub ejecuta `mantener-activo.yml` solo desde la rama `main`. Une esta rama con `main` para activar la tarea diaria.

### P11. Despliegue

```mermaid
flowchart TB
    subgraph GH["GitHub"]
        R["Repositorio"]
    end
    R -- "admin/" --> V["Vercel<br/>panel web"]
    R -- "movil/" --> E["EAS Build<br/>APK Android"]
    R -- "armar_base.py" --> SP["Supabase producción<br/>São Paulo"]
    E --> X["Xiaomi 11T y<br/>celulares de los jugadores"]
    V --> SP
    X --> SP
```

## 8. Qué falta y quién lo hace

| Tarea | Quién | Cuándo | Procedimiento |
|---|---|---|---|
| Restaurar el proyecto Supabase actual (está pausado) | Tú | Sábado 28 | `docs/PRODUCCION.md`, paso 0 |
| Crear el proyecto de producción y cargar la base | Tú | Sábado 28 | `docs/PRODUCCION.md`, sección A |
| Publicar el panel en Vercel | Tú | Sábado 28 | `docs/PRODUCCION.md`, sección C |
| Generar el APK de prueba con la base de producción | Tú | Domingo 29 | `docs/PRODUCCION.md`, sección D |
| Llenar la planilla de complejos privados | Tú | Domingo 29 | `datos/importar_planilla.py` |
| Probar la cuenta `superadmin` y activar el primer recinto real | Tú | Domingo 29 | `docs/PRUEBAS.md`, P-01 |
| Prueba con el dueño y 10 jugadores | Tú | Lunes 30 a miércoles 2 | `docs/PRUEBAS.md` |
| Corregir errores | Claude y tú | Lunes 30 a miércoles 2 | Anota cada error en `docs/PRUEBAS.md`, sección 5 |
| APK final 1.0.0 | Tú | Jueves 3 | `docs/PRODUCCION.md`, sección D |
| Presentación, video y ensayo | Tú | Viernes 4 y sábado 5 | `docs/DEMO.md` |

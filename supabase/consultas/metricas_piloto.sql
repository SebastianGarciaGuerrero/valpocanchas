-- Cifras del piloto para la presentación. Solo lectura: no cambia nada.
-- Uso: SQL Editor de Supabase (proyecto de producción). Ejecuta cada bloque por separado.
-- Solo entrega totales: ningún bloque muestra nombres, correos ni teléfonos.

-- 1. Catastro: recintos por estado y fuente
select estado, fuente, count(*) as recintos
from recintos
group by estado, fuente
order by estado, fuente;

-- 2. Canchas activas por tipo, y cuántas tienen precio
select tipo, count(*) as canchas, count(precio_hora) as con_precio,
       round(avg(precio_hora)) as precio_promedio
from canchas
where activa
group by tipo
order by canchas desc;

-- 3. Cuentas por rol
select rol, count(*) as cuentas
from perfiles
group by rol
order by rol;

-- 4. Reservas por tipo y estado (bloqueo = hora bloqueada por el dueño)
select tipo, estado, count(*) as reservas
from reservas
group by tipo, estado
order by tipo, estado;

-- 5. Tiempo de respuesta del dueño a una solicitud (mediana y máximo).
--    Aproximado: usa la última modificación de la reserva.
select count(*) as respondidas,
       justify_interval(percentile_cont(0.5) within group (order by updated_at - created_at)) as mediana,
       justify_interval(max(updated_at - created_at)) as maximo
from reservas
where tipo = 'normal' and estado in ('confirmada', 'rechazada');

-- 6. Jugadores distintos que reservaron, y reservas por jugador
select count(distinct jugador_id) as jugadores,
       count(*) as solicitudes,
       round(count(*)::numeric / nullif(count(distinct jugador_id), 0), 1) as por_jugador
from reservas
where tipo = 'normal';

-- 7. Horas más pedidas (hora de Chile)
select to_char(inicio at time zone 'America/Santiago', 'HH24:00') as hora, count(*) as solicitudes
from reservas
where tipo = 'normal'
group by 1
order by solicitudes desc, hora
limit 5;

-- 8. Ocupación por cancha en los últimos 7 días: horas tomadas / horas de atención
with dias as (
  select ((now() at time zone 'America/Santiago')::date - g) as fecha from generate_series(1, 7) g
),
canchas_activas as (
  select c.id, c.nombre, r.nombre as recinto
  from canchas c join recintos r on r.id = c.recinto_id
  where c.activa and r.estado = 'activo'
),
oferta as (
  select ca.id, count(*) as bloques
  from canchas_activas ca, dias d, disponibilidad(ca.id, d.fecha) b
  group by ca.id
),
tomadas as (
  select ca.id, count(*) as bloques
  from canchas_activas ca
  join reservas re on re.cancha_id = ca.id and re.estado = 'confirmada'
  where re.inicio >= (((now() at time zone 'America/Santiago')::date - 7)::timestamp at time zone 'America/Santiago')
    and re.inicio < (((now() at time zone 'America/Santiago')::date)::timestamp at time zone 'America/Santiago')
  group by ca.id
)
select ca.recinto, ca.nombre as cancha, coalesce(t.bloques, 0) as bloques_tomados, o.bloques as bloques_ofrecidos,
       round(100.0 * coalesce(t.bloques, 0) / nullif(o.bloques, 0), 1) as ocupacion_pct
from canchas_activas ca
join oferta o on o.id = ca.id
left join tomadas t on t.id = ca.id
order by ocupacion_pct desc nulls last;

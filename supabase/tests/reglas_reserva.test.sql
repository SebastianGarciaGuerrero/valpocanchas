-- Pruebas de las reglas de negocio en la base (se corren con psql sobre una base
-- con 00_simula_supabase.sql + la migración). Cada línea "OK:" es una verificación superada.
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
\o /dev/null

create function pg_temp.afirma(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then
    raise exception 'FALLA: %', p_msg;
  end if;
  raise notice 'OK: %', p_msg;
end $$;

create function pg_temp.espera_error(p_sql text, p_contiene text, p_msg text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'FALLA: % (se esperaba un error y no lo hubo)', p_msg;
exception when others then
  if sqlerrm like 'FALLA:%' then
    raise;
  end if;
  if position(p_contiene in sqlerrm) = 0 then
    raise exception 'FALLA: % (error distinto: "%")', p_msg, sqlerrm;
  end if;
  raise notice 'OK: % -> "%"', p_msg, sqlerrm;
end $$;

-- Usuarios de prueba
\set super  '00000000-0000-0000-0000-000000000001'
\set dueno1 '00000000-0000-0000-0000-000000000002'
\set dueno2 '00000000-0000-0000-0000-000000000003'
\set jugA   '00000000-0000-0000-0000-00000000000a'
\set jugB   '00000000-0000-0000-0000-00000000000b'

insert into auth.users (id, email, raw_user_meta_data) values
  (:'super',  'super@valpo.test',  '{"nombre_completo": "Administración general"}'),
  (:'dueno1', 'dueno1@valpo.test', '{"nombre_completo": "Dueño Uno", "rol": "superadmin"}'),
  (:'dueno2', 'dueno2@valpo.test', '{"nombre_completo": "Dueño Dos"}'),
  (:'jugA',   'a@valpo.test',      '{"nombre_completo": "Jugador A"}'),
  (:'jugB',   'b@valpo.test',      '{"nombre_completo": "Jugador B"}');

select pg_temp.afirma((select count(*) from perfiles) = 5, 'registrarse crea el perfil automáticamente');
select pg_temp.afirma((select rol from perfiles where id = :'dueno1') = 'jugador',
  'el rol nunca se toma de los metadatos que manda el cliente');

update perfiles set rol = 'superadmin' where id = :'super';

-- Fechas de prueba en hora de Chile
select ((now() at time zone 'America/Santiago')::date + 1) as manana \gset
select ((now() at time zone 'America/Santiago')::date + 5) as en5dias \gset
select (:'manana'::date + time '19:00') at time zone 'America/Santiago' as m19,
       (:'manana'::date + time '19:30') at time zone 'America/Santiago' as m1930,
       (:'manana'::date + time '20:00') at time zone 'America/Santiago' as m20,
       (:'manana'::date + time '21:00') at time zone 'America/Santiago' as m21,
       (:'manana'::date + time '23:00') at time zone 'America/Santiago' as m23,
       (:'manana'::date + time '08:00') at time zone 'America/Santiago' as m08,
       (:'manana'::date - 2 + time '19:00') at time zone 'America/Santiago' as ayer19,
       (:'en5dias'::date + time '19:00') at time zone 'America/Santiago' as d5_19,
       (:'manana'::date + 40 + time '19:00') at time zone 'America/Santiago' as d40 \gset

-- ---------------------------------------------------------------- superadmin
set role authenticated;
select set_config('request.jwt.claim.sub', :'super', false) \g /dev/null

insert into recintos (nombre, sector, latitud, longitud, estado, fuente)
values ('Recinto Piloto', 'Playa Ancha', -33.03, -71.64, 'catastro', 'manual'),
       ('Otro Recinto', 'Cerro Alegre', -33.04, -71.62, 'catastro', 'manual'),
       ('Sin Ubicación', null, null, null, 'catastro', 'ind'),
       ('Recinto Oculto', null, -33.05, -71.60, 'oculto', 'manual');
select id as r1 from recintos where nombre = 'Recinto Piloto' \gset
select id as r2 from recintos where nombre = 'Otro Recinto' \gset
select id as r3 from recintos where nombre = 'Sin Ubicación' \gset

select pg_temp.espera_error(format('select activar_recinto(%s, %L)', :r3, :'dueno1'),
  'necesita su ubicación', 'no se activa un recinto sin ubicación en el mapa');
select activar_recinto(:r1, :'dueno1') \g /dev/null
select activar_recinto(:r2, :'dueno2') \g /dev/null
select pg_temp.afirma((select rol from perfiles where id = :'dueno1') = 'admin_recinto',
  'activar un recinto convierte al dueño en admin_recinto');

-- ---------------------------------------------------------------- dueño 1 configura
select set_config('request.jwt.claim.sub', :'dueno1', false) \g /dev/null

insert into horarios_atencion (recinto_id, dia_semana, abre, cierra)
select :r1, d, '09:00', '23:00' from generate_series(0, 6) d;
insert into canchas (recinto_id, nombre, tipo, superficie, precio_hora)
values (:r1, 'Cancha 1', 'baby_futbol', 'pasto_sintetico', 25000),
       (:r1, 'Cancha 2', 'futbol_7', 'pasto_sintetico', 40000);
select id as c1 from canchas where nombre = 'Cancha 1' \gset
select id as c2 from canchas where nombre = 'Cancha 2' \gset

select pg_temp.afirma((select count(*) from canchas where recinto_id = :r1) = 2,
  'un recinto puede tener varias canchas');
select pg_temp.espera_error(format('insert into canchas (recinto_id, nombre, tipo) values (%s, ''X'', ''futsal'')', :r2),
  'row-level security', 'un dueño no puede crear canchas en un recinto ajeno');
select pg_temp.espera_error(format('update recintos set estado = ''oculto'' where id = %s', :r1),
  'permission denied', 'un dueño no puede cambiar el estado de su recinto (solo el administrador general)');
select pg_temp.espera_error(format('delete from canchas where id = %s', :c1),
  'permission denied', 'nadie borra canchas: se desactivan');

select pg_temp.afirma((select count(*) from disponibilidad(:c1, :'manana'::date)) = 14,
  'de 09:00 a 23:00 salen 14 bloques de una hora');
select pg_temp.afirma(
  (select to_char(min(inicio) at time zone 'America/Santiago', 'HH24:MI') from disponibilidad(:c1, :'manana'::date)) = '09:00',
  'el primer bloque es a las 09:00 hora de Chile');

-- ---------------------------------------------------------------- CP-001: reserva exitosa
select set_config('request.jwt.claim.sub', :'jugA', false) \g /dev/null
select pg_temp.afirma((select estado from solicitar_reserva(:c1, :'m19')) = 'pendiente',
  'CP-001: el jugador A pide mañana 19:00 y queda pendiente de aprobación');
select pg_temp.afirma((select count(*) from ocupacion where cancha_id = :c1) = 1,
  'la ocupación pública se actualiza al instante (para el tiempo real)');

-- ---------------------------------------------------------------- jugador B
select set_config('request.jwt.claim.sub', :'jugB', false) \g /dev/null
select pg_temp.espera_error(format('select solicitar_reserva(%s, %L)', :c1, :'m19'),
  'no está disponible', 'B no puede tomar el mismo bloque');
select pg_temp.espera_error(format('select solicitar_reserva(%s, %L)', :c1, :'m1930'),
  'no está disponible', 'no se puede reservar fuera de los bloques (19:30)');
select pg_temp.espera_error(format('select solicitar_reserva(%s, %L)', :c1, :'m23'),
  'no está disponible', 'no se puede reservar después del cierre');
select pg_temp.espera_error(format('select solicitar_reserva(%s, %L)', :c1, :'m08'),
  'no está disponible', 'no se puede reservar antes de abrir');
select pg_temp.espera_error(format('select solicitar_reserva(%s, %L)', :c1, :'ayer19'),
  'no está disponible', 'no se puede reservar en el pasado');
select pg_temp.espera_error(format('select solicitar_reserva(%s, %L)', :c1, :'d40'),
  '30 días', 'no se puede reservar a más de 30 días');
select pg_temp.afirma((select count(*) from reservas) = 0,
  'B no ve las reservas de otros (privacidad)');
select pg_temp.afirma(
  (select libre from disponibilidad(:c1, :'manana'::date) where inicio = :'m19') = false
  and (select libre from disponibilidad(:c1, :'manana'::date) where inicio = :'m20') = true,
  'pero sí ve qué bloques están ocupados y cuáles libres');
select pg_temp.espera_error(
  format('insert into reservas (cancha_id, jugador_id, inicio, fin) values (%s, %L, %L, %L)', :c1, :'jugB', :'m20', :'m21'),
  'permission denied', 'nadie inserta reservas directo: solo por la función que valida');
select pg_temp.espera_error(format('update perfiles set rol = ''superadmin'' where id = %L', :'jugB'),
  'permission denied', 'un jugador no puede subirse de rol');
update perfiles set telefono = '+56 9 1234 5678' where id = :'jugB';
select pg_temp.afirma((select telefono from perfiles where id = :'jugB') is not null,
  'un jugador sí puede editar su teléfono');
select pg_temp.espera_error(format('select activar_recinto(%s, %L)', :r1, :'jugB'),
  'Solo el administrador general', 'un jugador no puede activar recintos');

-- ---------------------------------------------------------------- límite y cancelación
select set_config('request.jwt.claim.sub', :'jugA', false) \g /dev/null
select solicitar_reserva(:c1, :'m20') \g /dev/null
select solicitar_reserva(:c1, :'d5_19') \g /dev/null
select pg_temp.espera_error(format('select solicitar_reserva(%s, %L)', :c2, :'m21'),
  '3 reservas activas', 'un jugador tiene como máximo 3 reservas futuras');
select pg_temp.espera_error(format('select cancelar_reserva(id) from reservas where inicio = %L and cancha_id = %s', :'m19', :c1),
  '48 horas', 'no se puede cancelar con menos de 48 horas');
select pg_temp.afirma(
  (select r.estado from reservas x, cancelar_reserva(x.id) r where x.inicio = :'d5_19' and x.cancha_id = :c1) = 'cancelada',
  'sí se puede cancelar con más de 48 horas');

select set_config('request.jwt.claim.sub', :'jugB', false) \g /dev/null
select pg_temp.afirma((select estado from solicitar_reserva(:c1, :'d5_19')) = 'pendiente',
  'una hora cancelada vuelve a quedar libre para otro jugador');
select pg_temp.espera_error(
  format('select cancelar_reserva(%s)', (select max(reserva_id) from ocupacion o where o.inicio = :'m19')),
  'Reserva no encontrada', 'B no puede cancelar la reserva de A');
select pg_temp.afirma((select count(*) from ocupacion where cancha_id = :c1) = 3,
  'la ocupación pública refleja solo reservas vivas');

-- ---------------------------------------------------------------- administración
select set_config('request.jwt.claim.sub', :'dueno2', false) \g /dev/null
select pg_temp.espera_error(
  format('select responder_reserva(%s, ''confirmada'')', (select reserva_id from ocupacion o where o.inicio = :'m19')),
  'Reserva no encontrada', 'el dueño de otro recinto no puede tocar estas reservas');
select pg_temp.afirma((select count(*) from perfiles where id = :'jugA') = 0,
  'el dueño de otro recinto no ve los datos de los jugadores');

select set_config('request.jwt.claim.sub', :'dueno1', false) \g /dev/null
select id as res_a19 from reservas where cancha_id = :c1 and inicio = :'m19' \gset
select pg_temp.afirma((select estado from responder_reserva(:res_a19, 'confirmada')) = 'confirmada',
  'el dueño confirma la solicitud');
select pg_temp.espera_error(format('select responder_reserva(%s, ''rechazada'')', :res_a19),
  'No se puede pasar', 'una confirmada no se puede rechazar');
select pg_temp.afirma((select nombre_completo from perfiles where id = :'jugA') = 'Jugador A',
  'el dueño ve el nombre de quien le reservó');
select pg_temp.espera_error(format('select bloquear_horario(%s, %L, %L, ''Mantención'')', :c1, :'m19', :'m21'),
  'Ya hay reservas', 'no se puede bloquear encima de reservas');
select pg_temp.afirma(
  (select estado from bloquear_horario(:c1, :'m21', :'m23', 'Mantención')) = 'confirmada',
  'el dueño bloquea de 21:00 a 23:00');
select pg_temp.afirma((select count(*) from disponibilidad(:c1, :'manana'::date) where libre) = 14 - 4,
  'quedan libres 10 de 14 bloques (19, 20 reservados; 21 y 22 bloqueados)');

-- ---------------------------------------------------------------- horas fijas
select extract(dow from :'manana'::date)::smallint as dow_manana \gset
select id as fijo1 from crear_horario_fijo(:c2, 'Los Galácticos', :dow_manana::smallint, '21:00',
  :'manana'::date, :'manana'::date + 27) \gset
select pg_temp.afirma(
  (select count(*) from reservas where horario_fijo_id = :fijo1 and estado = 'confirmada') = 4,
  'una hora fija de 4 semanas crea 4 reservas confirmadas');
select pg_temp.espera_error(
  format('select crear_horario_fijo(%s, %L, %s::smallint, %L, %L, %L)', :c2, 'Otro equipo', :dow_manana, '21:00',
         :'manana', (:'manana'::date + 27)::text),
  'ya está ocupado', 'una hora fija que choca no se crea');
select pg_temp.afirma((select count(*) from horarios_fijos) = 1,
  'y no deja una hora fija a medio crear');
select terminar_horario_fijo(:fijo1) \g /dev/null
select pg_temp.afirma(
  (select count(*) from reservas where horario_fijo_id = :fijo1 and estado = 'cancelada') = 4,
  'terminar la hora fija libera las semanas que no se han jugado');

-- Una hora fija que parte en el pasado solo crea las fechas que todavía no se juegan.
select extract(dow from :'manana'::date - 2)::smallint as dow_ayer \gset
select id as fijo2 from crear_horario_fijo(:c2, 'Parte en el pasado', :dow_ayer::smallint, '10:00',
  :'manana'::date - 9, :'manana'::date + 5) \gset
select pg_temp.afirma(
  (select count(*) from reservas where horario_fijo_id = :fijo2) = 1
  and (select min(inicio) from reservas where horario_fijo_id = :fijo2) > now(),
  'una hora fija no crea reservas en fechas que ya pasaron');

-- ---------------------------------------------------------------- activar por correo y cambiar estado
select pg_temp.espera_error(format('select activar_recinto_por_correo(%s, %L)', :r3, 'dueno1@valpo.test'),
  'Solo el administrador general', 'un dueño no puede activar recintos por correo');
select pg_temp.espera_error(format('select cambiar_estado_recinto(%s, ''oculto'')', :r1),
  'Solo el administrador general', 'un dueño no puede cambiar el estado de un recinto');

select set_config('request.jwt.claim.sub', :'super', false) \g /dev/null
insert into recintos (nombre, latitud, longitud, estado, fuente)
values ('Cuarto Recinto', -33.06, -71.61, 'catastro', 'manual');
select id as r4 from recintos where nombre = 'Cuarto Recinto' \gset
select pg_temp.espera_error(format('select activar_recinto_por_correo(%s, %L)', :r4, 'nadie@valpo.test'),
  'No existe una cuenta', 'activar con un correo sin cuenta avisa que debe registrarse');
select estado as r4_estado, admin_id as r4_admin from activar_recinto_por_correo(:r4, '  DUENO1@valpo.test ') \gset
select pg_temp.afirma(:'r4_estado' = 'activo' and :'r4_admin' = :'dueno1',
  'activar por correo asigna al dueño (sin importar mayúsculas ni espacios)');
select pg_temp.espera_error(format('select cambiar_estado_recinto(%s, ''activo'')', :r3),
  'primero asígnale un dueño', 'no se reactiva un recinto sin dueño ni ubicación');
select estado as r4_estado from cambiar_estado_recinto(:r4, 'catastro') \gset
select pg_temp.afirma(:'r4_estado' = 'catastro', 'el administrador general devuelve un recinto al catastro');
select estado as r4_estado from cambiar_estado_recinto(:r4, 'activo') \gset
select pg_temp.afirma(:'r4_estado' = 'activo', 'y lo reactiva, porque ya tiene dueño');
select estado as r4_estado from cambiar_estado_recinto(:r4, 'oculto') \gset
select pg_temp.afirma(:'r4_estado' = 'oculto', 'o lo oculta del catastro');

-- ---------------------------------------------------------------- privacidad y recintos ocultos
select set_config('request.jwt.claim.sub', :'dueno1', false) \g /dev/null
select pg_temp.espera_error(
  format('select crear_horario_fijo(%s, ''X'', %s::smallint, ''12:00'', %L, %L, %L)', :c2, :dow_manana, :'manana', :'manana', :'dueno2'),
  'todavía no ha reservado', 'un dueño no vincula a una cuenta ajena para leer sus datos');
select pg_temp.afirma((select count(*) from perfiles where id = :'dueno2') = 0,
  'y sigue sin ver el perfil de esa cuenta');
select pg_temp.afirma(
  (select jugador_id from crear_horario_fijo(:c2, 'Jugador A', :dow_manana::smallint, '12:00', :'manana'::date, :'manana'::date, :'jugA')) = :'jugA',
  'sí vincula una hora fija a un jugador que ya reservó en su recinto');

select set_config('request.jwt.claim.sub', :'super', false) \g /dev/null
select cambiar_estado_recinto(:r1, 'oculto') \g /dev/null
select set_config('request.jwt.claim.sub', :'jugA', false) \g /dev/null
select pg_temp.afirma((select count(*) from canchas c join recintos r on r.id = c.recinto_id where c.id = :c1) = 1,
  'quien reservó en un recinto que se ocultó lo sigue viendo en Mis reservas');
select set_config('request.jwt.claim.sub', :'dueno2', false) \g /dev/null
select pg_temp.afirma(
  (select count(*) from canchas where recinto_id = :r1) = 0
  and (select count(*) from horarios_atencion where recinto_id = :r1) = 0,
  'nadie más ve las canchas ni el horario de un recinto oculto');
select set_config('request.jwt.claim.sub', :'super', false) \g /dev/null
select cambiar_estado_recinto(:r1, 'activo') \g /dev/null

select set_config('request.jwt.claim.sub', :'jugB', false) \g /dev/null
select pg_temp.espera_error(format('update perfiles set nombre_completo = repeat(''x'', 121) where id = %L', :'jugB'),
  'perfiles_nombre_largo', 'el nombre tiene un largo máximo');

-- ---------------------------------------------------------------- visitante sin sesión
reset role;
select set_config('request.jwt.claim.sub', '', false) \g /dev/null
set role anon;
select pg_temp.afirma((select count(*) from recintos) = 3,
  'sin sesión se ve el catastro (activos y no activos) pero no los ocultos');
select pg_temp.afirma((select count(*) from disponibilidad(:c1, :'manana'::date)) = 14,
  'sin sesión se ve la disponibilidad');
select pg_temp.espera_error('select count(*) from reservas', 'permission denied',
  'sin sesión no se leen reservas');
select pg_temp.espera_error(format('select solicitar_reserva(%s, %L)', :c1, :'m20'),
  'permission denied', 'sin sesión no se reserva');
reset role;

\echo 'Todas las pruebas pasaron.'

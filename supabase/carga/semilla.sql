-- Datos sintéticos para medir carga (docs/ESCALA.md). Solo en una base local desechable.
-- Uso: psql -v nrec=<recintos> -v nact=<activos> -v njug=<jugadores> -f semilla.sql
\set ON_ERROR_STOP on
set session_replication_role = replica; -- sin triggers: se llena ocupacion a mano
insert into auth.users(id,email) select md5('u'||g)::uuid, 'u'||g||'@x.cl' from generate_series(1,:njug+:nact+1) g;
insert into perfiles(id,nombre_completo,telefono,rol)
 select md5('u'||g)::uuid,'Persona '||g,'+56900000000',
  (case when g=:njug+:nact+1 then 'superadmin' when g>:njug then 'admin_recinto' else 'jugador' end)::rol_usuario
 from generate_series(1,:njug+:nact+1) g;
insert into recintos(nombre,direccion,sector,latitud,longitud,estado,admin_id,telefono_contacto,fuente,fuente_ref,descripcion,institucion_administradora)
 select 'Recinto deportivo número '||g,'Avenida de ejemplo '||g,'Sector '||(g%200),-33-random(),-71.7+random(),
  (case when g<=:nact then 'activo' else 'catastro' end)::estado_recinto, case when g<=:nact then md5('u'||(:njug+g))::uuid end,
  '+56322000000','osm','way/'||g,'Cancha identificada en OpenStreetMap; tipo estimado por tamaño.','Municipalidad'
 from generate_series(1,:nrec) g;
insert into canchas(recinto_id,nombre,tipo,superficie,precio_hora)
 select r.id,'Cancha '||k,'baby_futbol','pasto_sintetico',25000 from recintos r, generate_series(1,2) k;
insert into horarios_atencion select r.id,d,'09:00','23:00' from recintos r, generate_series(0,6) d where estado='activo';
-- un año de historia y 14 días hacia adelante, ocupación cercana a 50 %
insert into reservas(cancha_id,jugador_id,tipo,inicio,fin,estado)
 select c.id, md5('u'||(1+floor(random()*:njug))::int)::uuid,'normal',t,t+interval '1 hour',
   (case when f>=current_date then (case when random()<.3 then 'pendiente' else 'confirmada' end) when random()<.15 then 'cancelada' else 'confirmada' end)::estado_reserva
 from canchas c join recintos r on r.id=c.recinto_id and r.estado='activo',
  generate_series(current_date-365,current_date+14,interval '1 day') f,
  generate_series(9,22) h, lateral (select (f::date+make_time(h,0,0)) at time zone 'America/Santiago' as t) x
 where random()<.5;
insert into ocupacion select id,cancha_id,inicio,fin from reservas where estado in('pendiente','confirmada');
set session_replication_role = origin;
vacuum analyze;
select (select count(*) from recintos) recintos,(select count(*) from canchas) canchas,(select count(*) from reservas) reservas,(select count(*) from perfiles) perfiles, pg_size_pretty(pg_database_size(current_database())) tam;

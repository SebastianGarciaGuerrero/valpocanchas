-- Generado automáticamente por datos/importar_municipal.py. No editar a mano: corregir el CSV y volver a generar.
-- Fuente: listado de recintos deportivos de la I. Municipalidad de Valparaíso (diciembre de 2026).
-- Se carga después de catastro_ind.sql y catastro_osm.sql. Idempotente: se puede aplicar varias veces.
begin;

-- Si falta un recinto con el que se cruza el listado, no se carga nada: se perdería sin aviso.
do $$ begin
  if (select count(*) from recintos where (fuente, fuente_ref) in (('osm', 'way/196347396'), ('osm', 'way/274036804'), ('osm', 'way/172349676'), ('ind', 'BA002T0007721-23-parque-alejo-barrios'), ('osm', 'way/173081196'), ('osm', 'way/273899026'), ('ind', 'BA002T0007721-19-estadio-o-higgins-2-partes'), ('osm', 'way/490516533'), ('ind', 'BA002T0007721-23-estadio-elias-figueroa'), ('osm', 'way/1557358979'), ('osm', 'way/201658909'), ('osm', 'way/605638545'), ('ind', 'BA002T0007721-22-pobl-heroes-del-mar'), ('osm', 'node/384844829'), ('ind', 'BA002T0007721-21-cancha-luis-club-emilio-recabarren'), ('osm', 'way/242991020'), ('ind', 'BA002T0007721-23-polideportivo'))) <> 17 then
    raise exception 'Carga antes catastro_ind.sql y catastro_osm.sql';
  end if;
end $$;

-- N° 1: Auditorio Guillermo Bravo (ya estaba)
update canchas set superficie = 'tierra'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'osm' and fuente_ref = 'way/196347396' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Guillermo Bravo' then 'Auditorio Guillermo Bravo' else nombre end,
  direccion = coalesce(direccion, 'Camino Cintura, Av. Alemania / Cap. Ignacio Carrera Pinto'), sector = 'Cerro Cordillera',
  institucion_administradora = coalesce(institucion_administradora, 'I. Municipalidad de Valparaíso'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol, baby fútbol, básquetbol.')
where fuente = 'osm' and fuente_ref = 'way/196347396' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 2: Auditorio Osmán Pérez Freire (ya estaba)
update canchas set superficie = 'pasto_sintetico'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'osm' and fuente_ref = 'way/274036804' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Auditorio Osmán Pérez Freire' then 'Auditorio Osmán Pérez Freire' else nombre end,
  direccion = coalesce(direccion, 'Av. Alemania S/N'), sector = 'Cerro Florida',
  institucion_administradora = coalesce(institucion_administradora, 'I. Municipalidad de Valparaíso'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol, básquetbol, tenis.')
where fuente = 'osm' and fuente_ref = 'way/274036804' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 3: Auditorio Manuel Guerrero (La Laguna) (ya estaba)
update canchas set superficie = 'pasto_sintetico'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'osm' and fuente_ref = 'way/172349676' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Cancha La Laguna' then 'Auditorio Manuel Guerrero (La Laguna)' else nombre end,
  direccion = coalesce(direccion, 'Arratia N° 418 con Calle Santa Inés N° 28 y Calle Santa Rita N° 587'), sector = 'Cerro Larraín',
  institucion_administradora = coalesce(institucion_administradora, 'I. Municipalidad de Valparaíso'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol.')
where fuente = 'osm' and fuente_ref = 'way/172349676' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 4: Cancha Ercilla
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Cancha Ercilla', 'General Belgrano con Chaigneaux', 'Cerro Barón', -33.042316, -71.597927,
  'catastro', 'municipal', 'muni-cancha-ercilla', 'Liga Forjadores',
  'Según el listado de la Municipalidad de Valparaíso: futbolito. Ubicación: © OpenStreetMap contributors.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol 7', 'futbol_7', 'pasto_sintetico', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-cancha-ercilla'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 5: Cancha Merlet
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Cancha Merlet', 'Calles Michelet, Sócrates y Mazzini S/N', 'Cerro Cordillera', -33.038803, -71.630949,
  'catastro', 'municipal', 'muni-cancha-merlet', 'Cordillera Básquet',
  'Según el listado de la Municipalidad de Valparaíso: básquetbol. Ubicación: © OpenStreetMap contributors.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-cancha-merlet'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 6: Multicancha El Tordo (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Multicancha El Tordo', 'Av. Matta a la altura del N° 2073 junto a planta de ESVAL', 'Cerro Los Placeres', null, null,
  'catastro', 'municipal', 'muni-multicancha-el-tordo', null,
  'Según el listado de la Municipalidad de Valparaíso: futbolito.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol 7', 'futbol_7', 'pasto_sintetico', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-multicancha-el-tordo'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 7: Complejo Deportivo Alejo Barrios – Parque Alejo Barrios (ya estaba)
update canchas set superficie = 'tierra'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'ind' and fuente_ref = 'BA002T0007721-23-parque-alejo-barrios' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Complejo Deportivo Alejo Barrios – Parque Alejo Barrios' then 'Complejo Deportivo Alejo Barrios – Parque Alejo Barrios' else nombre end,
  direccion = coalesce(direccion, 'Subdelegación de Playa Ancha'), sector = 'Playa Ancha',
  institucion_administradora = coalesce(institucion_administradora, 'IND'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol.')
where fuente = 'ind' and fuente_ref = 'BA002T0007721-23-parque-alejo-barrios' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 8: Multicancha Cerro Perdices (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Multicancha Cerro Perdices', 'Plazuela Agustín Escobar, Camino Cintura', 'Cerro Perdices', null, null,
  'catastro', 'municipal', 'muni-multicancha-cerro-perdices', null,
  'Según el listado de la Municipalidad de Valparaíso: baby fútbol, básquetbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-multicancha-cerro-perdices'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 9: Auditorio Tranque Seco (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Auditorio Tranque Seco', 'Pob. Villa Primavera, Sector Quinta Los Aromos', 'Rodelillo', null, null,
  'catastro', 'municipal', 'muni-auditorio-tranque-seco', 'I. Municipalidad de Valparaíso',
  'Según el listado de la Municipalidad de Valparaíso: básquetbol, futbolito, baby fútbol, vóleibol, patinaje, bádminton.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-auditorio-tranque-seco'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 10: Cancha 1er Sector (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Cancha 1er Sector', 'José María Caro S/N Lt Equip Cancha', 'Playa Ancha', null, null,
  'catastro', 'municipal', 'muni-cancha-1er-sector', 'Bien nacional de uso público',
  'Según el listado de la Municipalidad de Valparaíso: básquetbol, baby fútbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-cancha-1er-sector'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 11: Auditorio Benito Parraguez (ya estaba)
update canchas set superficie = 'pasto_sintetico'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'osm' and fuente_ref = 'way/173081196' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Auditorio Benito Parraguez' then 'Auditorio Benito Parraguez' else nombre end,
  direccion = coalesce(direccion, 'Obispo Eduardo Gimpert'), sector = 'Cerro Los Placeres',
  institucion_administradora = coalesce(institucion_administradora, 'I. Municipalidad de Valparaíso'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol.')
where fuente = 'osm' and fuente_ref = 'way/173081196' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 12: Auditorio Julio Barrera / Pedro Aguirre Cerda (ya estaba)
update canchas set superficie = 'tierra'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'osm' and fuente_ref = 'way/273899026' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Cancha de fútbol – Cerro La Cruz' then 'Auditorio Julio Barrera / Pedro Aguirre Cerda' else nombre end,
  direccion = coalesce(direccion, 'El Vergel 674'), sector = 'Cerro La Cruz',
  institucion_administradora = coalesce(institucion_administradora, 'I. Municipalidad de Valparaíso'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol, baby fútbol, básquetbol.')
where fuente = 'osm' and fuente_ref = 'way/273899026' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 13: Estadio O'Higgins (ya estaba)
update canchas set superficie = 'tierra'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'ind' and fuente_ref = 'BA002T0007721-19-estadio-o-higgins-2-partes' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Estadio O''Higgins' then 'Estadio O''Higgins' else nombre end,
  direccion = coalesce(direccion, 'J Washington 1662'), sector = 'Cerro O''Higgins',
  institucion_administradora = coalesce(institucion_administradora, 'I. Municipalidad de Valparaíso'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol, básquetbol, vóleibol, artes marciales, futsal, atletismo.')
where fuente = 'ind' and fuente_ref = 'BA002T0007721-19-estadio-o-higgins-2-partes' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 14: Estadio Placilla (ya estaba)
update canchas set superficie = 'pasto_sintetico'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'osm' and fuente_ref = 'way/490516533' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Cancha de fútbol – Villa Mauricio Rugendas' then 'Estadio Placilla' else nombre end,
  direccion = coalesce(direccion, 'Avenida Segundo Sur 2'), sector = 'Placilla',
  institucion_administradora = coalesce(institucion_administradora, 'I. Municipalidad de Valparaíso'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol.')
where fuente = 'osm' and fuente_ref = 'way/490516533' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 15: Complejo Deportivo Alejo Barrios – Estadio Elias Figueroa (ya estaba)
update canchas set superficie = 'pasto_natural'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'ind' and fuente_ref = 'BA002T0007721-23-estadio-elias-figueroa' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Complejo Deportivo Alejo Barrios – Estadio Elias Figueroa' then 'Complejo Deportivo Alejo Barrios – Estadio Elias Figueroa' else nombre end,
  direccion = coalesce(direccion, 'G González de Hontaneda'), sector = 'Playa Ancha',
  institucion_administradora = coalesce(institucion_administradora, 'IND'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol, atletismo.')
where fuente = 'ind' and fuente_ref = 'BA002T0007721-23-estadio-elias-figueroa' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 16: Club Deportivo Los Placeres (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Los Placeres', 'San Guillermo 1002', 'Cerro Los Placeres', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-los-placeres', 'C.D. Los Placeres',
  'Según el listado de la Municipalidad de Valparaíso: futbolito, tenis de mesa.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-los-placeres'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 17: Multicancha La Básica (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Multicancha La Básica', 'Cordillera de los Andes S/N Rodelillo', 'Rodelillo', null, null,
  'catastro', 'municipal', 'muni-multicancha-la-basica', 'C.D. Miguel Lucero',
  'Según el listado de la Municipalidad de Valparaíso: baby fútbol, básquetbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-multicancha-la-basica'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 18: Club Deportivo Unión Valencia (Plaza Bilbao) (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Unión Valencia (Plaza Bilbao)', 'Sold Barrera 385', 'Playa Ancha', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-union-valencia-plaza-bilbao', 'C.D. Unión Valencia',
  'Según el listado de la Municipalidad de Valparaíso: baby fútbol, básquetbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-union-valencia-plaza-bilbao'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 19: Club Deportivo Orompello (ya estaba)
update canchas set superficie = 'cemento'
where tipo = 'multicancha' and recinto_id in (select id from recintos where fuente = 'osm' and fuente_ref = 'way/1557358979' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Cancha techada del Orompollo' then 'Club Deportivo Orompello' else nombre end,
  direccion = coalesce(direccion, 'Barros Arana 275'), sector = 'Cerro Esperanza',
  institucion_administradora = coalesce(institucion_administradora, 'C.D. Orompello'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: baby fútbol, básquetbol.')
where fuente = 'osm' and fuente_ref = 'way/1557358979' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 20: Club Deportivo Aguas Buenas (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Aguas Buenas', 'Primera Sur 215', 'Placilla', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-aguas-buenas', 'C.D. Aguas Buenas',
  'Según el listado de la Municipalidad de Valparaíso: futbolito.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol 7', 'futbol_7', 'pasto_sintetico', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-aguas-buenas'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 21: Club Deportivo Atlético Porvenir (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Atlético Porvenir', 'Avda. de la Costa S/N', 'Playa Ancha', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-atletico-porvenir', null,
  'Según el listado de la Municipalidad de Valparaíso: futbolito.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol 7', 'futbol_7', 'tierra', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-atletico-porvenir'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 22: Cancha La Campana (ya estaba)
update canchas set superficie = 'tierra'
where tipo = 'futbol_7' and recinto_id in (select id from recintos where fuente = 'osm' and fuente_ref = 'way/201658909' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Cancha La Campana' then 'Cancha La Campana' else nombre end,
  direccion = coalesce(direccion, 'Puntilla'), sector = 'Cerro Toro',
  institucion_administradora = coalesce(institucion_administradora, 'C.D. La Campana'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: futbolito.')
where fuente = 'osm' and fuente_ref = 'way/201658909' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 23: Club Deportivo Árabe
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Árabe', 'Colón 2732', 'Almendral', -33.050751, -71.607846,
  'catastro', 'municipal', 'muni-club-deportivo-arabe', null,
  'Según el listado de la Municipalidad de Valparaíso: básquetbol. Ubicación: © OpenStreetMap contributors.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-arabe'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 24: Club Deportivo Santa Teresa
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Santa Teresa', 'Pérez 560', 'Cerro Yungay', -33.051271, -71.63523,
  'catastro', 'municipal', 'muni-club-deportivo-santa-teresa', 'Club Santa Teresa',
  'Según el listado de la Municipalidad de Valparaíso: futbolito. Ubicación: © OpenStreetMap contributors.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol 7', 'futbol_7', 'pasto_sintetico', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-santa-teresa'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 25: Club Deportivo Arturo Prat (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Arturo Prat', 'A Potable 199', 'Cerro Alegre Alto', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-arturo-prat', 'C.D. Arturo Prat',
  'Según el listado de la Municipalidad de Valparaíso: futbolito.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-arturo-prat'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 26: Club Deportivo Jiménez Unido (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Jiménez Unido', 'Pj Sin Nombre Lt 57', 'Cerro Jiménez', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-jimenez-unido', 'Club Jiménez Unido',
  'Según el listado de la Municipalidad de Valparaíso: futbolito.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol 7', 'futbol_7', 'pasto_sintetico', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-jimenez-unido'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 27: Club Deportivo Juventud Pajonal
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Juventud Pajonal', 'Quilicura 803', 'Cerro Pajonal', -33.057413, -71.605067,
  'catastro', 'municipal', 'muni-club-deportivo-juventud-pajonal', 'Club Juventud Pajonal',
  'Según el listado de la Municipalidad de Valparaíso: futbolito. Ubicación: © OpenStreetMap contributors.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol 7', 'futbol_7', 'pasto_sintetico', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-juventud-pajonal'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 28: Club Deportivo Once Estrellas (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Once Estrellas', 'El Vergel 339', 'El Vergel', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-once-estrellas', 'C.D. Once Estrellas',
  'Según el listado de la Municipalidad de Valparaíso: futbolito.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-once-estrellas'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 29: Club Deportivo Ramaditas Basket (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Ramaditas Basket', 'Pasaje 315 Ramaditas', 'Ramaditas', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-ramaditas-basket', 'C.D. Ramaditas Basket',
  'Según el listado de la Municipalidad de Valparaíso: básquetbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-ramaditas-basket'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 30: Club Deportivo Las Zorras (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Las Zorras', 'Tricot 45', 'Cerro O''Higgins', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-las-zorras', 'Club Las Zorras',
  'Según el listado de la Municipalidad de Valparaíso: futbolito.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol 7', 'futbol_7', 'pasto_sintetico', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-las-zorras'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 31: Club Deportivo Placilla (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Placilla', 'Av. Central S/N', 'Placilla', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-placilla', 'C.D. Placilla',
  'Según el listado de la Municipalidad de Valparaíso: básquetbol, baby fútbol, vóleibol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-placilla'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 32: Plaza Esmeralda (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Plaza Esmeralda', 'Galleguillos', 'Cerro Monjas', null, null,
  'catastro', 'municipal', 'muni-plaza-esmeralda', 'Bien nacional de uso público',
  'Según el listado de la Municipalidad de Valparaíso: básquetbol, baby fútbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-plaza-esmeralda'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 33: Club Deportivo El Esfuerzo (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo El Esfuerzo', 'Calle Las Araucarias y Psje. 51 y 53, 4° Sector, Pob. Quebrada Verde', 'Playa Ancha', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-el-esfuerzo', 'Club El Esfuerzo',
  'Según el listado de la Municipalidad de Valparaíso: futbolito.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol 7', 'futbol_7', 'pasto_sintetico', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-el-esfuerzo'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 34: Multicancha Plaza La Conquista (ya estaba)
update canchas set superficie = 'cemento'
where tipo = 'multicancha' and recinto_id in (select id from recintos where fuente = 'osm' and fuente_ref = 'way/605638545' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Multicancha Plaza La Conquista' then 'Multicancha Plaza La Conquista' else nombre end,
  direccion = coalesce(direccion, 'La Conquista / Placeres'), sector = 'Cerro Los Placeres',
  institucion_administradora = coalesce(institucion_administradora, 'Bien nacional de uso público'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: básquetbol.')
where fuente = 'osm' and fuente_ref = 'way/605638545' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 35: Equipamiento Deportivo La Isla (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Equipamiento Deportivo La Isla', 'Población La Isla, C° San Roque', 'Cerro San Roque', null, null,
  'catastro', 'municipal', 'muni-equipamiento-deportivo-la-isla', 'C.D. La Isla',
  'Según el listado de la Municipalidad de Valparaíso: fútbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol', 'futbol_11', 'tierra', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-equipamiento-deportivo-la-isla'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 36: Pobl. Héroes del Mar (ya estaba)
update canchas set superficie = 'tierra'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'ind' and fuente_ref = 'BA002T0007721-22-pobl-heroes-del-mar' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Pobl. Héroes del Mar' then 'Pobl. Héroes del Mar' else nombre end,
  direccion = coalesce(direccion, 'San Francisco Lt A 1'), sector = 'Cerro Los Placeres',
  institucion_administradora = coalesce(institucion_administradora, 'IND'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol.')
where fuente = 'ind' and fuente_ref = 'BA002T0007721-22-pobl-heroes-del-mar' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 37: Club Deportivo Progreso (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Club Deportivo Progreso', 'Progreso Matta esq. Trujillo Mz N', 'Cerro Los Placeres', null, null,
  'catastro', 'municipal', 'muni-club-deportivo-progreso', 'Club Progreso',
  'Según el listado de la Municipalidad de Valparaíso: fútbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol', 'futbol_11', 'pasto_sintetico', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-club-deportivo-progreso'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 38: Cancha Plaza Miramar (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Cancha Plaza Miramar', 'Guillermo Plumer con Libertad S/N', 'Playa Ancha', null, null,
  'catastro', 'municipal', 'muni-cancha-plaza-miramar', 'C.D. Caupolicán',
  'Según el listado de la Municipalidad de Valparaíso: futbolito.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol 7', 'futbol_7', 'pasto_sintetico', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-cancha-plaza-miramar'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 39: Deportivo Playa Ancha (DPA)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Deportivo Playa Ancha (DPA)', 'Avenida Playa Ancha 451', 'Playa Ancha', -33.02831, -71.638753,
  'catastro', 'municipal', 'muni-deportivo-playa-ancha-dpa', 'DPA',
  'Según el listado de la Municipalidad de Valparaíso: futbolito, básquetbol, natación, tenis. Ubicación: © OpenStreetMap contributors.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', null, false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-deportivo-playa-ancha-dpa'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 40: Cancha Santa Marta (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Cancha Santa Marta', 'Santa Marta S/N St 1 Mz C', 'Playa Ancha', null, null,
  'catastro', 'municipal', 'muni-cancha-santa-marta', null,
  'Según el listado de la Municipalidad de Valparaíso: fútbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol', 'futbol_11', 'tierra', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-cancha-santa-marta'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 41: Fortín Prat
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Fortín Prat', 'G. Rawson 346, 364, 372 y 382', 'Plan', -33.046896, -71.607344,
  'catastro', 'municipal', 'muni-fortin-prat', 'Asociación de Básquetbol Valparaíso',
  'Según el listado de la Municipalidad de Valparaíso: básquetbol. Ubicación: © OpenStreetMap contributors.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', true
from recintos where fuente = 'municipal' and fuente_ref = 'muni-fortin-prat'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 42: Stadio Italiano (ya estaba)
update recintos set
  nombre = case when nombre = 'Stadio Italiano' then 'Stadio Italiano' else nombre end,
  direccion = coalesce(direccion, 'Amunátegui 2193 Lt 2 y Lt 3'), sector = 'Cerro Esperanza',
  institucion_administradora = coalesce(institucion_administradora, 'Club Estadio Italiano'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol, futbolito, tenis, pádel, básquetbol, vóleibol.')
where fuente = 'osm' and fuente_ref = 'node/384844829' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 43: Cancha La Tortuga (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Cancha La Tortuga', 'Cordero', 'Playa Ancha', null, null,
  'catastro', 'municipal', 'muni-cancha-la-tortuga', 'Bien nacional de uso público',
  'Según el listado de la Municipalidad de Valparaíso: baby fútbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Multicancha', 'multicancha', 'cemento', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-cancha-la-tortuga'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 44: Cancha Andrés Bahamondes (Luis Emilio Recabarren) (ya estaba)
update canchas set superficie = 'tierra'
where tipo = 'futbol_11' and recinto_id in (select id from recintos where fuente = 'ind' and fuente_ref = 'BA002T0007721-21-cancha-luis-club-emilio-recabarren' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Cancha Luis Emilio Recabarren' then 'Cancha Andrés Bahamondes (Luis Emilio Recabarren)' else nombre end,
  direccion = coalesce(direccion, 'Luis Emilio Recabarren'), sector = 'Playa Ancha',
  institucion_administradora = coalesce(institucion_administradora, 'I. Municipalidad de Valparaíso'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: fútbol.')
where fuente = 'ind' and fuente_ref = 'BA002T0007721-21-cancha-luis-club-emilio-recabarren' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 45: Cancha Elías Figueroa (Población Porvenir) (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Cancha Elías Figueroa (Población Porvenir)', 'Población Porvenir S/N Playa Ancha', 'Playa Ancha', null, null,
  'catastro', 'municipal', 'muni-cancha-elias-figueroa-poblacion-porvenir', null,
  'Según el listado de la Municipalidad de Valparaíso: fútbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol', 'futbol_11', 'tierra', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-cancha-elias-figueroa-poblacion-porvenir'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 46: Cancha El Hoyo de Montedónico (sin ubicación)
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ('Cancha El Hoyo de Montedónico', 'Población Montedonico', 'Playa Ancha', null, null,
  'catastro', 'municipal', 'muni-cancha-el-hoyo-de-montedonico', null,
  'Según el listado de la Municipalidad de Valparaíso: fútbol.')
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, 'Cancha de fútbol', 'futbol_11', 'tierra', false
from recintos where fuente = 'municipal' and fuente_ref = 'muni-cancha-el-hoyo-de-montedonico'
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);

-- N° 47: Club de Campo Don Elías Figueroa (ya estaba)
update canchas set superficie = 'pasto_sintetico'
where tipo = 'baby_futbol' and recinto_id in (select id from recintos where fuente = 'osm' and fuente_ref = 'way/242991020' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%');
update recintos set
  nombre = case when nombre = 'Club de Campo Don Elías Figueroa' then 'Club de Campo Don Elías Figueroa' else nombre end,
  direccion = coalesce(direccion, 'José Santos Ossa Valparaíso'), sector = 'Santos Ossa',
  institucion_administradora = coalesce(institucion_administradora, 'Privado'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: futbolito, tenis.')
where fuente = 'osm' and fuente_ref = 'way/242991020' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

-- N° 48: Complejo Deportivo Alejo Barrios – Polideportivo (ya estaba)
update recintos set
  nombre = case when nombre = 'Complejo Deportivo Alejo Barrios – Polideportivo' then 'Complejo Deportivo Alejo Barrios – Polideportivo' else nombre end,
  direccion = coalesce(direccion, 'González de Hontaneda'), sector = 'Playa Ancha',
  institucion_administradora = coalesce(institucion_administradora, 'IND'),
  descripcion = concat_ws(' ', descripcion, 'Según el listado de la Municipalidad de Valparaíso: multicanchas, cancha de futsal, piscina temperada.')
where fuente = 'ind' and fuente_ref = 'BA002T0007721-23-polideportivo' and admin_id is null and coalesce(descripcion, '') not like '%Según el listado de la Municipalidad de Valparaíso%';

commit;

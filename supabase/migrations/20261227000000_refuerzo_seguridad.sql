-- Refuerzo de seguridad (revisión del 27 de diciembre de 2026, docs/REVISION_SEGURIDAD.md).

-- 1. Una hora fija solo se vincula a un jugador que ya le reservó a ese recinto. Antes, un dueño podía
--    vincular cualquier cuenta con p_jugador y con eso leer su nombre y teléfono (política perfiles_ver).
create function privado.validar_jugador_hora_fija() returns trigger
language plpgsql security definer set search_path = public, privado as $$
begin
  if new.jugador_id is not null and not exists (
    select 1
    from reservas r
    join canchas c on c.id = r.cancha_id
    where r.jugador_id = new.jugador_id
      and r.tipo = 'normal'
      and c.recinto_id = (select recinto_id from canchas where id = new.cancha_id)
  ) then
    raise exception 'Ese jugador todavía no ha reservado en este recinto' using hint = 'NO_ENCONTRADA';
  end if;
  return new;
end $$;

revoke execute on function privado.validar_jugador_hora_fija() from public, anon, authenticated;

create trigger horarios_fijos_jugador before insert or update of jugador_id, cancha_id on horarios_fijos
  for each row execute function privado.validar_jugador_hora_fija();

-- 2. El límite de 3 reservas se cuenta de a una solicitud por jugador. Antes, varias solicitudes
--    enviadas al mismo tiempo no se veían entre sí y todas pasaban.
create or replace function solicitar_reserva(p_cancha bigint, p_inicio timestamptz)
returns reservas
language plpgsql security definer set search_path = public as $$
declare
  v_fin timestamptz;
  v_activas integer;
  v_reserva reservas;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para reservar' using hint = 'SIN_SESION';
  end if;

  if p_inicio > now() + interval '30 days' then
    raise exception 'Solo puedes reservar hasta 30 días hacia adelante' using hint = 'FUERA_DE_PLAZO';
  end if;

  -- Se suelta sola al terminar la transacción. No hace esperar a otros jugadores.
  perform pg_advisory_xact_lock(hashtextextended('solicitar_reserva:' || auth.uid()::text, 0));

  select d.fin into v_fin
  from disponibilidad(p_cancha, (p_inicio at time zone 'America/Santiago')::date) d
  where d.inicio = p_inicio and d.libre;

  if v_fin is null then
    raise exception 'Ese horario no está disponible' using hint = 'NO_DISPONIBLE';
  end if;

  select count(*) into v_activas
  from reservas
  where jugador_id = auth.uid() and tipo = 'normal'
    and estado in ('pendiente', 'confirmada') and inicio > now();

  if v_activas >= 3 then
    raise exception 'Tienes 3 reservas activas; espera a jugarlas o cancela una' using hint = 'LIMITE_RESERVAS';
  end if;

  insert into reservas (cancha_id, jugador_id, tipo, inicio, fin, estado, creada_por)
  values (p_cancha, auth.uid(), 'normal', p_inicio, v_fin, 'pendiente', auth.uid())
  returning * into v_reserva;

  return v_reserva;
exception
  when exclusion_violation then
    raise exception 'Lo sentimos, alguien ganó esta hora' using hint = 'HORARIO_OCUPADO';
end $$;

-- 3. Un recinto oculto también oculta sus canchas y su horario (antes se leían sin sesión).
--    Quien reservó ahí sigue viendo el recinto en "Mis reservas": sin él, la app se cerraba.
create function privado.reservo_en(p_recinto bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from reservas r join canchas c on c.id = r.cancha_id
    where c.recinto_id = p_recinto and r.jugador_id = auth.uid()
  )
$$;

alter policy recintos_ver on recintos
  using (estado <> 'oculto' or admin_id = auth.uid() or privado.es_superadmin() or privado.reservo_en(id));

-- La subconsulta pasa por recintos_ver: se ve la cancha solo si se ve su recinto.
alter policy canchas_ver on canchas
  using (exists (select 1 from recintos r where r.id = recinto_id));
alter policy horarios_ver on horarios_atencion
  using (exists (select 1 from recintos r where r.id = recinto_id));

-- 4. Largo máximo del nombre y del teléfono, que escribe cada persona y lee el dueño del recinto.
--    NOT VALID: rige desde ahora y no revisa las filas que ya existen.
alter table perfiles
  add constraint perfiles_nombre_largo check (char_length(nombre_completo) <= 120) not valid,
  add constraint perfiles_telefono_largo check (char_length(telefono) <= 30) not valid;

create or replace function privado.crear_perfil_nuevo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, nombre_completo, telefono)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'nombre_completo', ''), 120),
    left(new.raw_user_meta_data ->> 'telefono', 30)
  );
  return new;
end $$;

-- Una hora fija ya no crea reservas en fechas u horas que pasaron (por ejemplo, la de hoy a las
-- 09:00 cuando se registra a las 18:00). Parte desde la primera fecha que todavía no se juega.
create or replace function crear_horario_fijo(
  p_cancha bigint, p_titular text, p_dia_semana smallint, p_hora_inicio time,
  p_desde date, p_hasta date, p_jugador uuid default null
)
returns horarios_fijos
language plpgsql security definer set search_path = public, privado as $$
declare
  v_fijo horarios_fijos;
  v_dur smallint;
  v_fecha date;
  v_inicio timestamptz;
begin
  if not administra_cancha(p_cancha) then
    raise exception 'Cancha no encontrada' using hint = 'NO_ENCONTRADA';
  end if;

  select duracion_bloque_min into v_dur from canchas where id = p_cancha;

  insert into horarios_fijos (cancha_id, titular, jugador_id, dia_semana, hora_inicio, vigente_desde, vigente_hasta, creado_por)
  values (p_cancha, p_titular, p_jugador, p_dia_semana, p_hora_inicio, p_desde, p_hasta, auth.uid())
  returning * into v_fijo;

  -- primer día de la vigencia que cae en el día de la semana pedido
  v_fecha := p_desde + ((p_dia_semana - extract(dow from p_desde)::int + 7) % 7);

  while v_fecha <= p_hasta loop
    v_inicio := (v_fecha + p_hora_inicio) at time zone 'America/Santiago';
    if v_inicio > now() then
      begin
        insert into reservas (cancha_id, jugador_id, tipo, horario_fijo_id, inicio, fin, estado, nota, creada_por)
        values (p_cancha, p_jugador, 'fija', v_fijo.id, v_inicio,
                v_inicio + make_interval(mins => v_dur), 'confirmada', p_titular, auth.uid());
      exception
        when exclusion_violation then
          raise exception 'El % a las % ya está ocupado', to_char(v_fecha, 'DD-MM-YYYY'), to_char(p_hora_inicio, 'HH24:MI')
            using hint = 'HORARIO_OCUPADO';
      end;
    end if;
    v_fecha := v_fecha + 7;
  end loop;

  return v_fijo;
end $$;

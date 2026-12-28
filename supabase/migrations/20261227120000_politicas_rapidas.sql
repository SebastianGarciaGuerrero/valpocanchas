-- Rendimiento de las políticas RLS (medición del 27 de diciembre de 2026, docs/ESCALA.md).
-- No cambia quién ve qué: cambia cuántas veces se calcula.
--
-- Antes, para cada reserva leída la base llamaba a administra_cancha(). Con 300 recintos activos,
-- el inicio del panel tardaba 4 segundos y ocupaba la base para todos los demás.
-- Ahora la base arma una vez por consulta la lista de canchas de quien pregunta y compara contra ella.
-- Los "(select ...)" son a propósito: así Postgres evalúa la función una sola vez y no una por fila.

create function privado.mis_canchas() returns setof bigint
language sql stable security definer set search_path = public as $$
  select c.id from canchas c join recintos r on r.id = c.recinto_id where r.admin_id = auth.uid()
$$;

-- Las políticas se evalúan con el rol de quien consulta, igual que las demás funciones de privado.
revoke execute on function privado.mis_canchas() from public;
grant execute on function privado.mis_canchas() to anon, authenticated;

alter policy reservas_ver on reservas
  using (jugador_id = (select auth.uid())
         or cancha_id in (select privado.mis_canchas())
         or (select privado.es_superadmin()));

alter policy fijos_ver on horarios_fijos
  using (jugador_id = (select auth.uid())
         or cancha_id in (select privado.mis_canchas())
         or (select privado.es_superadmin()));

alter policy perfiles_ver on perfiles
  using (id = (select auth.uid())
         or (select privado.es_superadmin())
         or exists (select 1 from reservas r
                    where r.jugador_id = perfiles.id and r.cancha_id in (select privado.mis_canchas())));

alter policy recintos_ver on recintos
  using (estado <> 'oculto'
         or admin_id = (select auth.uid())
         or (select privado.es_superadmin())
         or privado.reservo_en(id));

-- Solicitudes por responder: el panel las pide al abrir, cada minuto y con cada cambio.
create index reservas_pendientes_idx on reservas (inicio) where estado = 'pendiente';

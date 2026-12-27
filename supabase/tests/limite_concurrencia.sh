#!/usr/bin/env bash
# Límite de 3 reservas: el mismo jugador envía 5 solicitudes al mismo tiempo, desde 5 conexiones.
# Esperado: quedan 3 reservas vivas.
# Uso: PSQL="psql -h host -p puerto -U postgres -d base" ./limite_concurrencia.sh <cancha_id>
set -euo pipefail
CANCHA=${1:?falta el id de la cancha}
PSQL=${PSQL:-psql}
JUGADOR=00000000-0000-0000-0000-0000000000cc
$PSQL -X -q -c "insert into auth.users (id, email) values ('$JUGADOR', 'limite@valpo.test')"

for HORA in 09 10 11 13 14; do
  $PSQL -X -q -At >/dev/null 2>&1 <<SQL &
begin;
set role authenticated;
select set_config('request.jwt.claim.sub', '$JUGADOR', true) is not null;
select estado from solicitar_reserva($CANCHA, ((now() at time zone 'America/Santiago')::date + 3 + time '$HORA:00') at time zone 'America/Santiago');
select pg_sleep(0.5) is not null;
commit;
SQL
done
wait

VIVAS=$($PSQL -X -At -c "select count(*) from reservas where jugador_id = '$JUGADOR' and estado = 'pendiente'")
echo "Reservas vivas del jugador: $VIVAS"
if [ "$VIVAS" != "3" ]; then
  echo "FALLÓ: el límite es 3"
  exit 1
fi
echo "Límite OK: solicitudes simultáneas no pasan de 3"

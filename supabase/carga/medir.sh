#!/usr/bin/env bash
# Mide la carga que aguantan la base y la API, en local (docs/ESCALA.md). Demora cerca de 2 minutos.
# Necesita: un Postgres 16 local que se pueda ensuciar (PGHOST, PGPORT, PGUSER superusuario),
# PostgREST (github.com/PostgREST/postgrest/releases) y Node.
# Uso: POSTGREST=./postgrest ./supabase/carga/medir.sh muni|region
set -euo pipefail
cd "$(dirname "$0")/../.."
case "${1:-}" in
  muni) REC=150 ACT=40 JUG=8000 ;;
  region) REC=3000 ACT=300 JUG=60000 ;;
  *) echo "Uso: $0 muni|region"; exit 1 ;;
esac
export PGHOST=${PGHOST:-localhost} PGPORT=${PGPORT:-5432} PGUSER=${PGUSER:-postgres}
case "$PGHOST" in localhost|127.0.0.1|/*) ;; *) echo "Solo en local: PGHOST=$PGHOST"; exit 1 ;; esac
BASE=valpo_carga_$1
PUERTO=${PUERTO:-3105}
CONF=$(mktemp)

psql -qX -d postgres -c "drop database if exists $BASE with (force)" -c "create database $BASE"
export PGDATABASE=$BASE
psql -qX -v ON_ERROR_STOP=1 -f supabase/tests/00_simula_supabase.sql
for f in supabase/migrations/*.sql; do psql -qX -v ON_ERROR_STOP=1 -f "$f"; done
psql -qX -v ON_ERROR_STOP=1 <<'SQL'
-- PostgREST entrega la sesión en request.jwt.claims, igual que en Supabase.
create or replace function auth.uid() returns uuid language sql stable as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
$$;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticator') then create role authenticator login noinherit; end if;
end $$;
grant anon, authenticated to authenticator;
-- Los mismos límites de tiempo de Supabase.
alter role anon set statement_timeout = '3s';
alter role authenticated set statement_timeout = '8s';
alter role authenticator set statement_timeout = '8s';
SQL
psql -qX -v nrec=$REC -v nact=$ACT -v njug=$JUG -f supabase/carga/semilla.sql

cat > "$CONF" <<C
db-uri = "postgres://authenticator@$PGHOST:$PGPORT/$BASE"
db-schemas = "public"
db-anon-role = "anon"
db-pool = 10
db-max-rows = 1000
server-host = "127.0.0.1"
server-port = $PUERTO
jwt-secret = "secreto-de-prueba-de-al-menos-32-caracteres"
log-level = "crit"
C
"${POSTGREST:-postgrest}" "$CONF" & API=$!
trap 'kill $API; rm -f "$CONF"' EXIT
sleep 3

echo "--- una consulta a la vez"
for c in mapa horarios mis_reservas solicitudes calendario; do node supabase/carga/carga.mjs $PUERTO $REC $ACT $JUG $c 1 2; done
echo "--- 40 a la vez"
for c in horarios mapa reservar mezcla; do node supabase/carga/carga.mjs $PUERTO $REC $ACT $JUG $c 40 7; done

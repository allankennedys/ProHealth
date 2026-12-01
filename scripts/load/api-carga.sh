#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
ROTULO=${ROTULO:-execucao}
USERS=${USERS:-300}
LOGS=${LOGS:-1000}
FAMILIARES=${FAMILIARES:-30}
SEM_DESEMPENHO=${SEM_DESEMPENHO:-0}
JWT_SECRET=${JWT_SECRET:-segredo-de-teste-com-mais-de-32-caracteres-ok}
ID=$$
REDE=prohealth-carga-$ID
PG=prohealth-pg-$ID
REST=prohealth-rest-$ID
SAIDA=${SAIDA:-$(mktemp -d)}
mkdir -p "$SAIDA"
chmod 777 "$SAIDA"
limpar() {
  docker rm -f "$PG" "$REST" >/dev/null 2>&1 || true
  docker network rm "$REDE" >/dev/null 2>&1 || true
}
trap limpar EXIT

docker network create "$REDE" >/dev/null
docker run -d --rm --name "$PG" --network "$REDE" -e POSTGRES_PASSWORD=pw -p 127.0.0.1:0:5432 postgres:16 -c max_connections=200 -c shared_buffers=256MB >/dev/null
PORT=$(docker port "$PG" 5432/tcp | head -1 | sed 's/.*://')
export PGPASSWORD=pw PGOPTIONS="-c client_min_messages=warning"
P="psql -h 127.0.0.1 -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
for i in $(seq 1 40); do $P -c 'select 1' >/dev/null 2>&1 && break; sleep 1; done

$P -f supabase/tests/00_stub_supabase.sql
$P -f supabase/tests/01_base_schema.sql
for m in supabase/migrations/*.sql; do
  if [ "$SEM_DESEMPENHO" = "1" ] && [[ "$m" == *desempenho* ]]; then continue; fi
  $P -f "$m"
done

$P <<SQL
alter table glucose_logs disable trigger user;
alter table blood_pressure_logs disable trigger user;
insert into auth.users (id, email, raw_user_meta_data)
  select ('00000000-0000-4000-8000-'||lpad(g::text,12,'0'))::uuid, 'u'||g||'@t', '{"role":"idoso"}' from generate_series(1,$USERS) g;
insert into auth.users (id, email, raw_user_meta_data)
  select ('00000000-0000-4000-9000-'||lpad(g::text,12,'0'))::uuid, 'f'||g||'@t', '{"role":"familiar"}' from generate_series(1,$FAMILIARES) g;
insert into care_links (familiar_id, idoso_id)
  select ('00000000-0000-4000-9000-'||lpad(f::text,12,'0'))::uuid,
         ('00000000-0000-4000-8000-'||lpad((((f-1)*10+k) % $USERS + 1)::text,12,'0'))::uuid
  from generate_series(1,$FAMILIARES) f, generate_series(0,9) k
  on conflict do nothing;
insert into glucose_logs (user_id, glucose_mgdl, measured_at)
  select ('00000000-0000-4000-8000-'||lpad(u::text,12,'0'))::uuid, 70+random()*120, now()-(random()*400||' days')::interval
  from generate_series(1,$USERS) u, generate_series(1,$LOGS) l;
insert into blood_pressure_logs (user_id, systolic, diastolic, measured_at)
  select ('00000000-0000-4000-8000-'||lpad(u::text,12,'0'))::uuid, 100+random()*60, 60+random()*30, now()-(random()*400||' days')::interval
  from generate_series(1,$USERS) u, generate_series(1,$LOGS) l;
insert into alertas (paciente_id, tipo, mensagem, estado)
  select ('00000000-0000-4000-8000-'||lpad(u::text,12,'0'))::uuid, 'glicemia_alta', 'Glicemia alta', (array['pendente','visto','resolvido'])[1+(a % 3)]
  from generate_series(1,$USERS) u, generate_series(1,200) a;
alter table glucose_logs enable trigger user;
alter table blood_pressure_logs enable trigger user;
analyze;
SQL

$P <<'SQL'
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticator') then
    create role authenticator login password 'pw' noinherit;
  end if;
end $$;
grant anon, authenticated to authenticator;
SQL

docker run -d --rm --name "$REST" --network "$REDE" \
  -e PGRST_DB_URI="postgres://authenticator:pw@$PG:5432/postgres" \
  -e PGRST_DB_SCHEMAS=public \
  -e PGRST_DB_ANON_ROLE=anon \
  -e PGRST_JWT_SECRET="$JWT_SECRET" \
  -e PGRST_DB_POOL=40 \
  -e PGRST_DB_MAX_ROWS=1000 \
  postgrest/postgrest >/dev/null

for i in $(seq 1 40); do
  if docker run --rm --network "$REDE" curlimages/curl -s -o /dev/null "http://$REST:3000/" 2>/dev/null; then break; fi
  sleep 1
done

JWT_SECRET="$JWT_SECRET" USERS="$USERS" FAMILIARES="$FAMILIARES" node scripts/load/gerar-jwt.js "$SAIDA/tokens.json"

docker run --rm --network "$REDE" \
  -v "$PWD/scripts/load:/scripts:ro" -v "$SAIDA:/saida" \
  -e API_URL="http://$REST:3000" -e TOKENS_FILE=/saida/tokens.json -e ROTULO="$ROTULO" \
  grafana/k6 run --quiet /scripts/k6-api.js | tee "$SAIDA/k6.txt" || true

if [ -n "${ANALISE:-}" ]; then
  $P -c "select extract(epoch from now())" >/dev/null
  bash "$ANALISE" "$PORT" "$SAIDA" || true
fi
cp "$SAIDA/resumo.json" "${RESUMO_DESTINO:-/dev/null}" 2>/dev/null || true
echo "resultados em $SAIDA"

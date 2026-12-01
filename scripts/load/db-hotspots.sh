#!/bin/bash
# Carga no nível do banco (Postgres 16 descartável): semeia dados, compara plano/latência com e sem índices
# e roda pgbench nas consultas do painel. Complementa o k6 (que exige um projeto Supabase de teste).
set -euo pipefail
cd "$(dirname "$0")/../.."
NAME=prohealth-load-$$
docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=pw -p 127.0.0.1:0:5432 postgres:16 >/dev/null
trap 'docker stop "$NAME" >/dev/null 2>&1 || true' EXIT
PORT=$(docker port "$NAME" 5432/tcp | head -1 | sed 's/.*://')
export PGPASSWORD=pw PGOPTIONS="-c client_min_messages=warning"
P="psql -h 127.0.0.1 -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
for i in $(seq 1 40); do $P -c 'select 1' >/dev/null 2>&1 && break; sleep 1; done
$P -f supabase/tests/00_stub_supabase.sql
$P -f supabase/tests/01_base_schema.sql
for m in supabase/migrations/*.sql; do $P -f "$m"; done
USERS=${USERS:-300}; LOGS=${LOGS:-1000}   # 300 pacientes x 1000 medições x 2 tabelas = 600 mil linhas
$P <<SQL
alter table glucose_logs disable trigger user; alter table blood_pressure_logs disable trigger user;
insert into auth.users (id, email, raw_user_meta_data)
  select ('00000000-0000-4000-8000-'||lpad(g::text,12,'0'))::uuid, 'u'||g||'@t', '{"role":"idoso"}' from generate_series(1,$USERS) g;
insert into glucose_logs (user_id, glucose_mgdl, measured_at)
  select ('00000000-0000-4000-8000-'||lpad(u::text,12,'0'))::uuid, 70+random()*120, now()-(random()*400||' days')::interval
  from generate_series(1,$USERS) u, generate_series(1,$LOGS) l;
insert into blood_pressure_logs (user_id, systolic, diastolic, measured_at)
  select ('00000000-0000-4000-8000-'||lpad(u::text,12,'0'))::uuid, 100+random()*60, 60+random()*30, now()-(random()*400||' days')::interval
  from generate_series(1,$USERS) u, generate_series(1,$LOGS) l;
analyze;
SQL
Q="select id, glucose_mgdl, measured_at from glucose_logs where user_id='00000000-0000-4000-8000-000000000042' and measured_at >= now()-interval '30 days' order by measured_at desc limit 500"
echo "=== SEM índice (user_id, measured_at) ==="
$P -c "drop index glucose_logs_user_medido_idx; drop index blood_pressure_logs_user_medido_idx;"
$P -At -c "explain (analyze, buffers, summary) $Q" | grep -E "Scan|Sort|Execution|Buffers: shared" | head -6
echo "=== COM índice ==="
$P -c "create index glucose_logs_user_medido_idx on glucose_logs (user_id, measured_at desc); create index blood_pressure_logs_user_medido_idx on blood_pressure_logs (user_id, measured_at desc); analyze;"
$P -At -c "explain (analyze, buffers, summary) $Q" | grep -E "Scan|Sort|Execution|Buffers: shared" | head -6
echo "=== pgbench: 50 clientes simultâneos, 20 s, painel (glicemia+pressão 30 dias) ==="
cat > /tmp/painel-$$.sql <<'SQL'
\set u random(1, 300)
select id, glucose_mgdl, measured_at from glucose_logs where user_id=('00000000-0000-4000-8000-'||lpad(:u::text,12,'0'))::uuid and measured_at >= now()-interval '30 days' order by measured_at desc limit 500;
select id, systolic, diastolic, measured_at from blood_pressure_logs where user_id=('00000000-0000-4000-8000-'||lpad(:u::text,12,'0'))::uuid and measured_at >= now()-interval '30 days' order by measured_at desc limit 500;
SQL
docker cp /tmp/painel-$$.sql "$NAME":/painel.sql
docker exec -e PGPASSWORD=pw "$NAME" pgbench -U postgres -n -c 50 -j 4 -T 20 -f /painel.sql postgres | grep -E "tps|latency|transactions:"
echo "=== pgbench: escrita (INSERT de medição com triggers de alerta e auditoria) ==="
cat > /tmp/escrita-$$.sql <<'SQL'
\set u random(1, 300)
insert into glucose_logs (user_id, glucose_mgdl) values (('00000000-0000-4000-8000-'||lpad(:u::text,12,'0'))::uuid, 100+random()*100);
SQL
$P -c "alter table glucose_logs enable trigger user;"
docker cp /tmp/escrita-$$.sql "$NAME":/escrita.sql
docker exec -e PGPASSWORD=pw "$NAME" pgbench -U postgres -n -c 20 -j 4 -T 15 -f /escrita.sql postgres | grep -E "tps|latency|transactions:"
rm -f /tmp/painel-$$.sql /tmp/escrita-$$.sql

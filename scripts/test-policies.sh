#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
T=supabase/tests
if [ -n "${DATABASE_URL:-}" ]; then
  psql "$DATABASE_URL" -q -f $T/policies.test.sql
  exit $?
fi
NAME=prohealth-test-$$
docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=pw -p 127.0.0.1:0:5432 postgres:16 >/dev/null
trap 'docker stop "$NAME" >/dev/null 2>&1 || true' EXIT
PORT=$(docker port "$NAME" 5432/tcp | head -1 | sed 's/.*://')
export PGPASSWORD=pw PGOPTIONS="-c client_min_messages=warning"
for i in $(seq 1 40); do psql -h 127.0.0.1 -p "$PORT" -U postgres -qc 'select 1' >/dev/null 2>&1 && break; sleep 1; done
P="psql -h 127.0.0.1 -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
$P -f $T/00_stub_supabase.sql
$P -f $T/01_base_schema.sql
for m in supabase/migrations/*.sql; do $P -f "$m"; done
for m in supabase/migrations/*.sql; do $P -f "$m"; done
$P -P pager=off -f $T/policies.test.sql

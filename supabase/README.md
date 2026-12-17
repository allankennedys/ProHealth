# Backend (Supabase)

1. `supabase link --project-ref vedrbhldjowxpilucyfo`
2. `supabase db push` - aplica `migrations/20261105000000_idoso_familiar.sql`
   (se o banco restaurado ainda não tiver as tabelas base, rode antes `supabase db pull` e commite).
3. Segredos do Web Push: `supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=https://allankennedys.github.io/ProHealth/`
   (a pública é a mesma de `EXPO_PUBLIC_VAPID_PUBLIC_KEY`). Depois `supabase functions deploy process-alerts`
4. Agende a função a cada 5 minutos (SQL Editor, com `pg_cron` e `pg_net` habilitados):

```sql
select cron.schedule('process-alerts', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://vedrbhldjowxpilucyfo.supabase.co/functions/v1/process-alerts',
    headers := jsonb_build_object('Authorization', 'Bearer <SERVICE_ROLE_KEY>')
  );
$$);
```

Alertas de valor fora da faixa são gerados por triggers no banco (`alerta_glicemia`, `alerta_pressao`);
a função cuida de medições atrasadas e do envio por Web Push às inscrições de `push_subscriptions`, com texto sem nome nem valores. SMS ainda não está integrado (ponto marcado no código).

## Governança (migration `20261201000000_governanca.sql`)

- **Alertas**: `pendente → visto → resolvido`, sem reabrir (trigger `alertas_ciclo_de_vida`, mensagens em português).
- **Perfis**: `role` ∈ idoso/familiar; o cliente nunca altera `role`/`codigo_vinculo` (trigger `profiles_proteger`).
  Quem entra pelo Google escolhe uma vez em `definir_perfil`.
- **Auditoria** (`audit_log`): append-only (UPDATE/DELETE/TRUNCATE bloqueados até para superusuário), login via trigger em `auth.users`.
- **Consentimento** (`consentimentos`): histórico de aceite/revogação com hora do servidor, escrito só por `registrar_consentimento`.
- **Exclusão de conta**: RPC `excluir_minha_conta()` (cascade em todas as tabelas; `audit_log` guarda só o id).
- **Persistência**: índices `(user_id, measured_at desc)`, índice parcial de alertas abertos, RPCs transacionais `criar_medicamento` / `excluir_medicamento`.

### Testes das policies
`scripts/test-policies.sh` sobe um Postgres 16 descartável (Docker) com stub do Supabase e roda `supabase/tests/policies.test.sql`
(117 casos permitido/negado por tabela e perfil). Com Supabase CLI: `supabase db reset` e
`DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres scripts/test-policies.sh`.
As tabelas base (`supabase/tests/01_base_schema.sql`) foram reconstituídas do DER só para o teste.
**Antes do `db push` em produção**: confira se as policies "próprio usuário" existentes continuam (a migration não as remove).

### Carga
`scripts/load/db-hotspots.sh` (banco) e `scripts/load/k6-leituras.js` (API, exige projeto Supabase de teste).

# Plano de capacidade e teste de carga

> Os números abaixo são **hipóteses** para o grupo revisar e justificar na apresentação.

## Premissas
- Usuários cadastrados (meta): 2.000 pacientes + 3.000 familiares.
- Uso médio: cada paciente registra ~3 medições/dia; cada familiar abre o painel ~2×/dia.
- Pico: manhã (6h–9h, jejum e remédios). Fator de pico 5× a média horária.

## Estimativa
| Item | Cálculo | Resultado |
|---|---|---|
| Escritas/dia | 2.000 × 3 | 6.000 |
| Leituras de painel/dia | 3.000 × 2 × ~2 consultas | ~12.000 |
| Média por segundo (horário de pico, 3h) | (18.000 × 40% / 10.800 s) × fator 5 | ~3 req/s |
Folga ampla frente ao plano gratuito do Supabase (limite de conexões e de Realtime a verificar nas cotas atuais do plano).

## Pontos quentes e mitigação
- Realtime: um canal por paciente observado; remover no cleanup (já feito em `lib/data.ts`).
- Nenhum documento é atualizado por todos os usuários; medições são inserts independentes (UUIDs, sem ID sequencial).
- Cliente: timeout, retentativa com backoff e jitter e aviso de rede/lentidão implementados em `lib/rede.ts` (`criarFetch`, usado em `supabase.js`; aviso em `components/AvisoDeRede.tsx`; testes em `__tests__/rede.test.ts`).
- Degradação: se o servidor de alertas atrasar, medições continuam sendo gravadas; alertas atrasados são reprocessados pela função a cada 5 min.

## Teste de carga
`scripts/load/k6-leituras.js` (k6). Metas sugeridas: p95 < 800 ms, erros < 1%.
```bash
k6 run -e SUPABASE_URL=... -e SUPABASE_ANON_KEY=... -e TEST_EMAIL=... -e TEST_PASSWORD=... scripts/load/k6-leituras.js
```
Use **conta de teste e projeto de teste**, nunca dados reais. Anexe o relatório (com percentis) à entrega.

## Teste de carga no banco (2026-11-30)
`scripts/load/db-hotspots.sh` — Postgres 16, 300 pacientes × 1.000 medições × 2 tabelas (600 mil linhas), 50 clientes simultâneos, 20 s.

| Consulta/cenário | Resultado |
|---|---|
| Painel (30 dias) **sem** índice `(user_id, measured_at)` | seq scan, ~3.100 buffers, ~14 ms por worker (paralelo) |
| Painel **com** índice | index scan, 66 buffers, 0,15 ms |
| pgbench painel (glicemia+pressão), 50 clientes | ~5.400 tps, latência média 9 ms, 0 falhas |
| pgbench escrita (INSERT + triggers de alerta/auditoria), 20 clientes | ~3.000 tps, 6,5 ms, 0 falhas |

Ponto quente tratado: leitura do histórico (índice composto + `limit 500` + `range` na paginação).
Observação: cada medição gera uma linha em `audit_log` — acompanhar o crescimento (particionar por mês se passar de dezenas de milhões).
**O k6 contra a API (PostgREST/RLS) ainda não foi executado** (k6 e projeto de teste indisponíveis neste ambiente); o script foi estendido com alertas e paginação.

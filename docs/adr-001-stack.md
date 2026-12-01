# ADR-001 — Escolha da stack (Trilha B)

**Status:** proposto — aguardando aprovação do professor
**Data:** 2026-11-30

## Contexto
O ProHealth é um app para idosos registrarem glicemia e pressão e para familiares acompanharem à distância, com alertas. O projeto integrador pede Flutter + Firebase (Trilha A). Usar qualquer outra combinação é Trilha B e exige este documento.

## Decisão
- **Front-end:** React Native com Expo (SDK 54), TypeScript, Expo Router.
- **Back-end:** Supabase (PostgreSQL, Auth, Realtime, Edge Functions), com segurança por Row Level Security (RLS).
- **Monitoramento:** Sentry (falhas e traces de desempenho).
- **CI/CD:** GitHub Actions; build Android pelo EAS Build.

## Por que não Flutter + Firebase
- A equipe já domina JavaScript/TypeScript e React; o tempo do projeto não comportaria aprender Dart do zero.
- Uma única base de código gera Android, iOS e web (a versão web está publicada no GitHub Pages).
- O modelo de dados é relacional (paciente ↔ familiar, medições, alertas). Isso é natural em SQL, com chaves estrangeiras e restrições; no Firestore exigiria duplicar dados.
- O RLS aplica a autorização **no servidor**, por linha, o que cumpre o requisito de segurança fora da interface.

## Abordagem
Multiplataforma compilada para nativo (React Native), não híbrida/WebView. Acessa recursos nativos (notificações, PDF/compartilhamento, telefone) por módulos Expo.

## Equivalência com os serviços do Firebase (Seção 5 do enunciado)
| Firebase | Equivalente no projeto |
|---|---|
| Authentication | Supabase Auth |
| Firestore + Security Rules | PostgreSQL + RLS (`supabase/migrations/`) |
| Emulator Suite | Supabase CLI local (`supabase start`, Docker) |
| Crashlytics / Performance | Sentry (`lib/monitoring.ts`) |
| Cloud Functions | Edge Function `process-alerts` |
| Analytics | `lib/analytics.ts` (eventos gravados só com consentimento; migração `20261202000000_consentimento_e_eventos.sql`) |

## Consequências
- Critérios de referência da coluna "Trilha B" da Seção 6.
- Itens de Flutter (widget tests, DevTools, `flutter analyze`) são substituídos por Jest, React Native Testing, `expo lint`/`tsc` e Sentry.

## Riscos
- Exige a aprovação formal antes da entrega.
- O PIN de 4 dígitos do idoso reduz a força da senha (ver checklist de segurança).

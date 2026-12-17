# Documentação de manutenção

## Executar
```bash
npm install
npx expo start        # w = navegador; QR code = Expo Go
npm run typecheck     # TypeScript
npx expo lint         # análise estática
npm test              # testes (Jest)
npm run test:coverage # com cobertura
```
Variável opcional: `EXPO_PUBLIC_SENTRY_DSN` (sem ela o monitoramento fica desligado).

## Estrutura de pastas
| Pasta | Conteúdo |
|---|---|
| `app/` | Telas e rotas (Expo Router). `(auth)` login/cadastro; `(idoso)` e `(familiar)` são os dois módulos por perfil |
| `components/` | Componentes reutilizáveis (botão grande, gráficos, lembretes, perfil) |
| `lib/` | Regras e acesso a dados: `health.ts` (modelos, limites, classificação), `data.ts` (leitura de medições + tempo real), `session.tsx` (sessão/perfil), `reminders.ts`, `report.ts` (PDF), `monitoring.ts` (Sentry) |
| `supabase/` | Migrations SQL (tabelas, RLS, triggers) e Edge Function `process-alerts` |
| `__tests__/` | Testes automatizados |
| `docs/` | Documentação, diagramas, ADR |

## Arquitetura
```
Telas (app/) ──► hooks/contexto (lib/session, lib/data, lib/patients) ──► Supabase (RLS)
                          │
                          └─► regras puras testáveis (lib/health.ts)
```
Estado: Context API (`SessionProvider`, `PatientsProvider`). Navegação: Expo Router (arquivos = rotas, grupos por perfil com redirecionamento por `role`). Tempo real: canal `postgres_changes` do Supabase, removido no cleanup do `useEffect`.

**Limitações conhecidas (candidatas a refatoração):** várias telas ainda chamam `supabase` diretamente; não há camada de repositório abstrata nem injeção de dependências.

## Modelo de dados
Diagramas em `docs/diagramas/` (classes e DER). Tabelas: `profiles`, `care_links`, `glucose_logs`, `blood_pressure_logs`, `medicamentos`, `lembretes`, `alertas`. Autorização por RLS; alertas gerados por triggers (`alerta_glicemia`, `alerta_pressao`) e pela função `process-alerts` (medições atrasadas, a cada 5 min).

## Testes
Jest com `jest-expo`. Cobrem a classificação de glicemia/pressão, validação de horário e PIN e cálculo de idade (`lib/health.ts`). O CI roda lint, tipos e testes a cada push/PR (`.github/workflows/ci.yml`).

## Release
1. Atualize `version` em `app.json` (SemVer) e incremente `android.versionCode`.
2. `git tag v1.0.0 && git push --tags` dispara `.github/workflows/release.yml` (APK de teste via EAS, anexado à Release do GitHub). Requer o segredo `EXPO_TOKEN`.
3. Para a loja: `eas build --platform android --profile production` (AAB). A assinatura é gerenciada pelo EAS; **nenhum keystore entra no repositório**.
4. Ofuscação/minificação ativadas em `app.json` (`expo-build-properties`); `targetSdkVersion` 35.

## Atualização de dependências
`npx expo install --check` alinha as versões ao SDK. Para subir de SDK: `npx expo install expo@latest --fix`, depois rodar lint, tipos e testes. Dependências principais: `expo`, `react-native`, `expo-router`, `@supabase/supabase-js` (backend), `@sentry/react-native` (falhas), `jest-expo` (testes).

## Deploy web
Push na `main` publica no GitHub Pages (`deploy-web.yml`). O repositório precisa das variáveis `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_VAPID_PUBLIC_KEY` e do segredo `EXPO_PUBLIC_SUPABASE_ANON_KEY`; sem elas o deploy para.

PWA: `public/manifest.webmanifest`, `public/sw.js` (cache da interface e push) e `scripts/gerar-precache.js` (lista e versão do cache). Trocar a chave VAPID invalida as inscrições: cada familiar precisa ativar de novo.

## Login com Google e verificação de e-mail (configuração no painel)
O código do app está pronto (`lib/google-auth.ts`, `app/(auth)/login.tsx`); falta configurar o serviço:
1. **Verificação de e-mail:** Supabase → Authentication → Providers → Email → ativar *Confirm email*. O app já avisa "e-mail não confirmado" e permite reenviar.
2. **Google:** no Google Cloud Console crie um *OAuth Client ID* (tipo Web) com redirect `https://<projeto>.supabase.co/auth/v1/callback`; em Supabase → Providers → Google informe Client ID e Secret.
3. **Redirect do app:** em Supabase → Authentication → URL Configuration adicione `prohealth://auth-callback` (e `exp://…/--/auth-callback` para Expo Go).
4. O botão do Google aparece **somente no app nativo**; a versão web não muda.

**Perfil no primeiro login com Google:** o trigger `handle_new_user` atribui `idoso` por padrão, mas o perfil fica com `role_confirmed = false`; o app redireciona para `app/escolher-perfil.tsx`, onde o usuário escolhe o perfil.

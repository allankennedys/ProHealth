# Checklist de segurança essencial

Preencher **uma evidência por item** (trecho de código ou captura de tela) antes da entrega.
Legenda: ✅ atende | ⚠️ parcial | ❌ pendente. Itens ❌/⚠️ são lacunas reais conhecidas.

| # | Item | Status | Evidência / observação |
|---|---|---|---|
| 1 | Nenhum segredo no repositório | ✅ | `google-services.json` e `.env*.local` no `.gitignore`; `git ls-files` não os lista. A chave em `supabase.js` é a **anon** (pública por projeto), protegida por RLS. A `service_role` nunca no app |
| 2 | Autorização aplicada no servidor | ⚠️ | RLS em `care_links`, `alertas` etc. (`supabase/migrations/`). Usuário não altera o próprio `role` (trigger `profiles_proteger`, coberto por `supabase/tests/policies.test.sql`, rodado no CI) |
| 3 | Senhas/credenciais | ⚠️ | `pinToPassword` (`lib/health.ts`) completa o PIN de 4 dígitos com sufixo fixo: força efetiva é de 10.000 combinações; mitigação: rate-limit do Supabase Auth. Documentar o risco aceito |
| 4 | Sessão persistente segura | ⚠️ | Sessão em `AsyncStorage` (`supabase.js`). Considerar `expo-secure-store` no nativo |
| 5 | Tráfego criptografado | ✅ | Supabase só via HTTPS |
| 6 | Dados sensíveis fora de logs/relatórios de falha | ✅ | `sendDefaultPii: false` e `delete event.user` em `lib/monitoring.ts` |
| 7 | Dependências auditadas | ⚠️ | `npm audit` no CI (`ci.yml`), hoje sem bloquear |
| 8 | Build de release ofuscado e assinado | ✅ | `app.json` (minify/shrink) + assinatura gerenciada pelo EAS |
| 9 | Entrada validada | ⚠️ | Validação de PIN/horário/data no cliente (`lib/health.ts`); validar também no banco (constraints/triggers) |
| 10 | Exclusão de conta pelo app | ❌ | Não implementada |
| 11 | Login federado e verificação de e-mail | ⚠️ | Código no app pronto; ativar no painel (ver `docs/manutencao.md`) e anexar captura |

## Acessibilidade (Seção 6)
| Item | Status | Observação |
|---|---|---|
| Leitor de tela | ✅ | Todo campo tem `accessibilityLabel`; botões e abas com papel (`button`, `tab`, `switch`) e estado (`selected`, `checked`). Verificado nas 15 telas da versão web: nenhum elemento interativo sem nome. Teste: `__tests__/acessibilidade.test.tsx` |
| Texto ampliado | ✅ | Sem `allowFontScaling={false}`. Zoom de 200% nas 15 telas da versão web: nenhum texto cortado e nenhuma rolagem lateral. Linhas quebram em telas estreitas (`flexWrap`) e as abas mostram só o ícone quando o nome não cabe (`rotuloCabeNaAba` em `lib/ui.ts`) |
| Contraste | ✅ | Cores refeitas para WCAG 2.2: botão e links `#0B7285` (5,6:1 com branco), status `#1B6B3A` / `#7A5600` / `#A91E1F` (≥ 5,8:1 no fundo do cartão). Menor razão de texto no app: 4,7:1 (`#666` sobre `#E9E9E9`) |
| Área de toque ≥ 48 dp | ✅ | `minHeight: 48` em chips, campos e links; ícones com 48×48; `components/Interruptor.tsx` no lugar do `Switch` (40×20 na web). Medido nas 15 telas: nenhum alvo abaixo de 48 px |

# ProHealth: Cola da Pré-banca

Material de estudo para a apresentação. Está em 5 partes: (0) avisos que você precisa resolver antes de apresentar, (1) o projeto em resumo, (2) fala slide a slide, (3) glossário, (4) perguntas que a banca pode fazer, com respostas.

> Numeração usada aqui = deck atual de 21 slides: 1 Capa · 2 Introdução · 3 Justificativa · 4 Referencial Teórico · 5 Objetivo geral · 6 Objetivos específicos · 7 Usabilidade, Tecnologias e Segurança · 8 Metodologia · 9 a 14 Diagramas · 15 a 17 Telas do Sistema · 18 Engenharia de Requisitos e Modelagem · 19 Desenvolvimento Incremental e Verificação · 20 e 21 Referências.

---

## 0. Avisos: resolver ANTES de apresentar

### 0.1 Anotações do apresentador de OUTRO projeto
Os slides **8 a 14, 18 e 19** têm nas anotações do apresentador um texto copiado de outro trabalho: *"O projeto foi organizado em quatro camadas: borda, rede, serviços e aplicação... comunicação MQTT... simulador de sinais EMG e ESP32... latência, uptime, perda de pacotes"*. Nada disso tem a ver com o ProHealth. **Apague essas anotações**, senão você corre o risco de ler isso em voz alta ou de a banca ver no modo apresentador. (Os slides 15 a 17, criados agora, estão com as anotações limpas.)

### 0.2 Frase sobrando no slide 3
No slide 3 há a frase *"Justifica-se, portanto, o desenvolvimento de um protótipo acessível, inteligente e conectado, ampliando o alcance da **reabilitação**."* Isso também veio de outro trabalho (reabilitação). Troque por algo do ProHealth, por exemplo: *"Justifica-se, portanto, o desenvolvimento de um protótipo acessível e conectado, que apoie o acompanhamento domiciliar de glicemia e pressão arterial em idosos."* O rodapé "1.7.2013" e o "‹#›" que aparecem no texto exportado também parecem restos do modelo; confira se aparecem na tela.

### 0.3 O que está implementado × o que está só planejado (seja honesto na banca)
Conferi o código do repositório. O estado real é este:

| Item | Situação real hoje |
|---|---|
| Aplicação web publicada | **Existe e funciona**: https://allankennedys.github.io/ProHealth/ |
| Tecnologia do front | **React Native + Expo (TypeScript)**, exportado para web com *react-native-web*. Um código só serve para web e celular. |
| Supabase (Auth, PostgreSQL, RLS, Realtime) | **Implementado** (migrações em `supabase/migrations/`) |
| Alertas fora da faixa (triggers no banco) | **Implementado** |
| Alerta de medição atrasada (`pg_cron` + Edge Function `process-alerts`, a cada 5 min, 60 min de tolerância) | **Implementado** |
| Painel em tempo real (Supabase Realtime) | **Implementado** |
| Relatório em PDF (`expo-print`) | **Implementado** |
| Metas, vínculo por código, remédios e lembretes | **Implementado** |
| **PWA de verdade** (manifest, service worker, instalação na tela inicial) | **Não encontrei no código.** Não há `manifest.json` nem service worker. |
| **Web Push (VAPID)** | **Não implementado.** A função `process-alerts` hoje envia push pelo **Expo Push**, que só serve para o app nativo. Na web, o lembrete só toca com a aba aberta. |
| Tabela `push_subscriptions` | Está no diagrama ER, mas **não existe nas migrações**; o banco ainda tem a coluna `expo_push_token`. |
| SMS | Não integrado (README já diz isso). |
| Testes CT01 a CT14 | **Planejados**, não executados. |
| Avaliação com idosos/cuidadores | **Não feita** (só inferência de necessidades). |

**Como falar isso sem se prejudicar:** os slides e diagramas descrevem a *arquitetura-alvo* (PWA + Web Push). A frase segura é:

> "O protótipo já está publicado como aplicação web e roda no navegador. A camada PWA propriamente dita (manifest, service worker e Web Push) é a evolução prevista: os diagramas já a modelam, e hoje o envio de push do protótipo ainda usa o serviço do Expo, que atende o app nativo. Na web, o canal que funciona agora é o painel em tempo real."

**Nunca diga** "já instala na tela inicial", "já recebe notificação no navegador" ou "já testamos com idosos". Se algum professor perguntar algo desses itens, responda com o quadro acima.

Se der tempo antes da banca, o ideal é implementar o mínimo (manifest + service worker simples) e então poder afirmar "instalável". Posso ajudar nisso.

---

## 1. O projeto em resumo

### 1.1 Em 30 segundos
O **ProHealth** é uma aplicação web para acompanhar **glicemia e pressão arterial de pessoas idosas em casa**. O idoso registra as medições (com botões grandes e linguagem simples); o **familiar/cuidador** vinculado acompanha tudo em um painel em tempo real, define as metas de saúde, recebe **alertas** quando um valor sai da faixa ou quando o idoso esquece de medir, e gera um **relatório em PDF** para levar ao médico. Os dados de saúde são protegidos por controle de acesso no servidor (RLS) e pela LGPD.

### 1.2 Em 2 minutos
- **Problema:** idosos com diabetes e hipertensão anotam medições em cadernos e mensagens. Fica fragmentado, difícil de compartilhar com a família e de levar organizado à consulta.
- **Pergunta de pesquisa:** como desenvolver uma aplicação web simplificada que organize registros de glicemia e pressão e permita o acompanhamento por cuidadores autorizados, considerando usabilidade, acessibilidade e proteção de dados de saúde?
- **Solução:** dois perfis (paciente e familiar/cuidador) ligados por um **código de vínculo de 6 caracteres**. O paciente registra; o familiar acompanha.
- **Diferencial:** simplicidade para o idoso (entra só com e-mail + PIN de 4 números), vínculo explícito e autorizado, alertas automáticos, controle de acesso no banco e foco em acessibilidade (WCAG 2.2).
- **Limite declarado:** é **apoio informacional**. Não diagnostica, não prescreve, não substitui atendimento profissional. Os limites iniciais (glicemia 70 a 140; sistólica 90 a 140; diastólica 60 a 90) são parâmetros do software, não metas clínicas universais. Quem define as metas reais é o familiar, conforme orientação médica.

### 1.3 O que o sistema faz (resumo funcional)
**Paciente (idoso):** registra glicemia (em jejum, pós-refeição ou antes de dormir) e pressão (sistólica/diastólica); vê histórico e gráficos dos últimos 30 dias com cores (verde = normal, amarelo = atenção, vermelho = fora da faixa); cadastra remédios e horários de lembrete; define seus horários de medição; vê seu código de vínculo; liga para o contato de emergência.

**Familiar/cuidador:** vincula-se ao paciente digitando o código (pode acompanhar vários pacientes); vê painel com últimas medições, gráfico de 14 dias e alertas em tempo real; define as metas do paciente; gerencia os remédios; gera relatório em PDF (7, 30 ou 90 dias).

**Automático (servidor):** ao gravar uma medição, um *trigger* compara com as metas e cria alerta se estiver fora; a cada 5 minutos, uma função confere se alguém passou 60 minutos do horário combinado sem medir e cria o alerta de atraso, sem duplicar (chave única).

### 1.4 Como o status de cor é calculado
Dentro da faixa [mín, máx] → **verde**. Fora, mas por no máximo **10% da amplitude da faixa** (máx − mín) → **amarelo (atenção)**. Mais do que isso → **vermelho (fora da faixa)**. Na pressão vale o pior entre sistólica e diastólica. Exemplo: faixa de glicemia 70 a 140 (amplitude 70); 10% = 7; então 141 a 147 é amarelo e acima de 147 é vermelho.

### 1.5 Arquitetura em uma frase
**Cliente** (React Native/Expo exportado para web) ⇄ **Supabase** (Auth + PostgreSQL com RLS + Realtime) ⇄ **Edge Function** `process-alerts` agendada pelo `pg_cron`. O navegador fala direto com o Supabase por HTTPS; quem protege os dados é o banco (RLS), não o front.

```
Idoso/Familiar (navegador)
        │ HTTPS
        ▼
 Supabase ── Auth (login/JWT)
        ├─ PostgreSQL + RLS (dados e permissões)
        │     └─ triggers: alerta fora da faixa
        ├─ Realtime (painel atualiza sozinho)
        └─ Edge Function process-alerts ◄── pg_cron (a cada 5 min)
                 └─ cria alerta de atraso + envia notificação
```

### 1.6 Banco de dados (tabelas)
| Tabela | Para que serve |
|---|---|
| `auth.users` | contas (gerenciada pelo Supabase Auth; senha nunca em texto claro) |
| `profiles` | perfil: nome, papel (`idoso`/`familiar`), nascimento, telefone, contato de emergência, metas (glicose, sistólica, diastólica), horários de medição, `codigo_vinculo` |
| `care_links` | vínculo familiar ↔ idoso (par único, apaga em cascata) |
| `glucose_logs` | glicemia: valor (mg/dL), contexto, `measured_at` (com fuso) |
| `blood_pressure_logs` | pressão: sistólica, diastólica, `measured_at` |
| `medicamentos` / `lembretes` | remédios do paciente e seus horários |
| `alertas` | tipo, mensagem, `chave` única (anti-duplicação), `lido`, `enviado_push` |
| `push_subscriptions` | **só no diagrama** (planejada para o Web Push; ainda não criada) |

---

## 2. Fala slide a slide

Cada slide tem: **Fala** (leia com suas palavras, não decorado), **Pontos-chave** e **Cuidado/Pergunta provável**. Tempos sugeridos somam cerca de 15 a 18 minutos; ajuste ao tempo da banca.

### Slide 1: Capa (≈ 20 s)
**Fala:** "Bom dia/boa tarde, professores. Somos Allan Kennedy e Felipe, orientados pelo professor Gean Paulo Trabuco Lima. Vamos apresentar o ProHealth: uma aplicação web simplificada para o monitoramento de glicemia e hipertensão em idosos, com suporte a cuidadores."

**Pontos-chave:** tema completo em mente; dizer "aplicação web", pois é o canal do título.

### Slide 2: Introdução (≈ 1 min)
**Fala:** "O contexto é o acompanhamento domiciliar de glicemia e pressão arterial de idosos, que depende muito da rede de apoio e dos familiares. O desafio é que essas medições costumam ficar em cadernos e mensagens de celular, soltas, difíceis de compartilhar de forma estruturada. Isso nos levou à pergunta de pesquisa: como desenvolver uma aplicação web simplificada que organize os registros de glicemia e pressão e permita o acompanhamento por cuidadores autorizados, considerando usabilidade, acessibilidade e proteção de dados de saúde?"

**Pontos-chave:** 3 palavras da pergunta = **usabilidade, acessibilidade, proteção de dados**; "cuidadores **autorizados**" (vínculo).
**Pergunta provável:** "Por que idosos?" → população idosa crescendo (slide 4) e alta prevalência de diabetes e hipertensão.

### Slide 3: Justificativa (≈ 1 min)
**Fala:** "Temos três justificativas. A **social**: idosos e familiares precisam organizar e compartilhar informações de saúde compreensíveis no cuidado diário. A **técnica**: é difícil conciliar uma interface simples para o público idoso, registros clínicos consistentes e um controle de acesso rígido aos dados. E a **acadêmica**: aplicamos conceitos de Engenharia de Software num domínio sensível, a saúde digital, o mHealth."

**Pontos-chave:** social / técnica / acadêmica. Explique **mHealth** (seção 3 deste documento) em uma frase: "saúde apoiada por tecnologias móveis".
**Cuidado:** corrija a frase final sobre "reabilitação" (aviso 0.2).

### Slide 4: Referencial Teórico (≈ 1 min 30 s)
**Fala:** "Três pilares. Primeiro, **envelhecimento e doenças crônicas**: segundo o IBGE, a população idosa cresceu 56% entre 2010 e 2022, e no Vigitel a prevalência é de 31,4% para diabetes e 60,2% para hipertensão entre 65 anos ou mais. Segundo, **glicemia e pressão no acompanhamento domiciliar**: distinguimos metas clínicas individualizadas, parâmetros do software e diagnóstico médico. O sistema registra glicemia por contexto, que são jejum, pós-refeição e antes de dormir, e a pressão com seus componentes sistólico e diastólico, seguindo as diretrizes da Sociedade Brasileira de Diabetes e a Diretriz Brasileira de Hipertensão. Terceiro, **cuidado compartilhado e saúde digital**: o cuidador apoia a rotina sem tirar a autonomia do idoso, e o mHealth entra como apoio informacional, conforme Ministério da Saúde e OMS."

**Pontos-chave:** números (56%, 31,4%, 60,2%) com fonte (IBGE 2023; Vigitel 2025; Moura et al. 2025). **Confira os números nas fontes antes da banca** (não consegui verificar daqui).
**Pergunta provável:** "Quem define a meta de glicemia/pressão no sistema?" → o familiar, seguindo orientação médica; os valores padrão são só ponto de partida (RF26, RN10).

### Slide 5: Objetivo geral (≈ 30 s)
**Fala:** "Nosso objetivo geral é desenvolver a aplicação web ProHealth para o registro e o acompanhamento de glicemia e pressão arterial de pessoas idosas, com suporte a cuidadores autorizados e foco em usabilidade, acessibilidade e proteção de dados pessoais."

**Pontos-chave:** verbo **desenvolver**; os mesmos 3 focos da pergunta de pesquisa.

### Slide 6: Objetivos específicos (≈ 1 min)
**Fala:** "Para alcançá-lo, definimos quatro objetivos específicos: identificar as necessidades dos perfis de paciente e cuidador; elicitar e organizar requisitos funcionais, não funcionais e regras de negócio; projetar interfaces compreensíveis e acessíveis, na abordagem de aplicação web progressiva; e implementar os módulos de registros, vínculos, lembretes, alertas e relatórios em PDF."

**Pontos-chave:** os quatro verbos: **identificar, elicitar, projetar, implementar**. Cada um aparece depois: necessidades (slide 2/4), requisitos (18), interfaces (15 a 17), módulos (diagramas e telas).
**Cuidado:** "PWA" aqui é a abordagem de projeto (ver aviso 0.3).

### Slide 7: Usabilidade, Tecnologias e Segurança (≈ 2 min). **Slide denso, estude bem**
**Fala:** "Aqui estão as bases técnicas. Em **usabilidade e acessibilidade**, seguimos o Projeto Centrado no Ser Humano, da ISO 9241-210, e consideramos as barreiras do envelhecimento descritas por Wildenbos e colegas. Adotamos diretrizes da **WCAG 2.2**: contraste mínimo de 4,5 para 1, ampliação de texto em até 200%, alvos de toque de no mínimo 24 por 24 pixels e navegação por teclado. Na **arquitetura**, usamos o padrão cliente-servidor com abordagem RESTful. As tecnologias são HTML semântico, CSS3 com Flexbox e design responsivo, TypeScript, e o Supabase, que nos dá PostgreSQL, autenticação e segurança em nível de linha. O front é feito em React Native, que exportamos para a web. Em **segurança e privacidade**, dados de saúde são dados pessoais sensíveis pela LGPD, então aplicamos o **Row Level Security**, que garante no próprio banco que o cuidador só acesse pacientes vinculados."

**Pontos-chave:** ver glossário: WCAG, ISO 9241-210, MOLD-US, RESTful, Flexbox, responsivo, RLS, LGPD. Um exemplo concreto de RLS vale ouro: "`care_links` + função `is_caregiver_of(paciente)`; a política só libera a linha se existir vínculo."
**Perguntas prováveis:** "RLS, o que é?" "Por que React Native para web?" "O sistema é mesmo WCAG 2.2?" → declare que os critérios são **requisitos** e que a **inspeção item a item** (CT14) é parte da verificação, não afirme conformidade total.

### Slide 8: Metodologia (≈ 1 min)
**Fala:** "A pesquisa é **aplicada**, de caráter **exploratório e descritivo**, orientada ao desenvolvimento de software, e o artefato é o próprio ProHealth. Fizemos levantamento bibliográfico e documental: diretrizes de saúde, normas, especificações do W3C e da ISO, e análise documental dos diagramas do sistema. A Engenharia de Software segue o SWEBOK v4.0 e o Sommerville."

**Pontos-chave:** aplicada = gera solução prática; exploratória = conhece o problema; descritiva = descreve resultados/indicadores. **Sem coleta de dados com pessoas** (usamos dados fictícios).
**Cuidado:** anotações do slide têm texto de outro projeto (0.1).

### Slide 9: Diagrama de Casos de Uso (usuários) (≈ 1 min)
**Fala:** "Este diagrama mostra o que cada perfil faz. O ator abstrato **Usuário** reúne o que os dois perfis fazem: cadastrar conta, autenticar-se, recuperar acesso, editar perfil, configurar privacidade, gerenciar remédios e lembretes, e agora ativar notificações no navegador (UC24). O **Paciente** registra glicemia e pressão, consulta histórico e gráficos, recebe lembretes, aciona o contato de emergência e consulta o código de vínculo. O **Familiar/Cuidador** vincula-se ao paciente por código, seleciona qual paciente acompanhar, acompanha o painel, define metas, gera relatório em PDF e visualiza alertas. Cadastrar conta *inclui* aceitar os termos de uso."

**Pontos-chave:** **generalização** (Paciente e Familiar especializam Usuário); **«include»** (UC01 → UC07, obrigatório); 24 casos de uso no total (UC01 a UC24, contando os do diagrama 2).
**Pergunta provável:** "Qual a diferença entre include e extend?" → include é obrigatório (sempre acontece); extend é opcional/condicional (ex.: gerar alerta só *se* estiver fora da meta).

### Slide 10: Casos de Uso dos Alertas (≈ 1 min)
**Fala:** "Aqui detalhamos o subsistema de alertas. Há quatro atores: o Paciente, o Familiar, o **Agendador**, que é a rotina `pg_cron`, e o **serviço de push do navegador**. Quando o paciente registra glicemia ou pressão, pode ser gerado um alerta se o valor estiver fora da meta. O agendador dispara a detecção de medição atrasada. O sistema então envia a notificação ao familiar, e o familiar visualiza os alertas e os marca como lidos. O UC24 permite ao familiar ativar as notificações no navegador."

**Pontos-chave:** UC21 Gerar alerta, UC22 Detectar medição atrasada, UC23 Enviar notificação, UC19 Visualizar alertas, UC20 Marcar como lido, UC24 Ativar notificações. Atores **não humanos** (agendador e serviço de push) também aparecem em casos de uso.
**Cuidado:** o envio por Web Push é a arquitetura prevista (aviso 0.3).

### Slide 11: Diagrama de Classes (≈ 1 min 30 s)
**Fala:** "O diagrama de classes mostra a estrutura estática. A classe abstrata **Usuario** é especializada em **Paciente** e **Familiar**. Um paciente tem metas de saúde, registra **medições**, que são abstratas e se especializam em **MedicaoGlicemia** e **MedicaoPressao**, possui medicamentos com seus lembretes, e gera alertas. O familiar e o paciente se relacionam por **VinculoCuidado**, uma classe associativa única para cada par. Cada usuário pode ter várias **InscricaoPush**, uma por navegador. O **ServicoAlertas** detecta atrasos e envia as notificações."

**Pontos-chave:** **herança/generalização** (seta com triângulo vazado); **composição** (losango preenchido: MetasSaude e Lembrete só existem enquanto o dono existe); **classe associativa** (VinculoCuidado); **cardinalidades** (1, 0..*); **enumerações** (ContextoGlicemia, StatusMedicao, TipoAlerta).
**Pergunta provável:** "Por que Medicao é abstrata?" → nunca se cria uma "medição genérica", só de glicemia ou de pressão, e ambas compartilham `medidoEm` e `classificar()`.

### Slide 12: DER, Diagrama Entidade-Relacionamento (≈ 1 min 30 s)
**Fala:** "O DER é o modelo do banco no PostgreSQL. O centro é **profiles**, ligada a `auth.users` do Supabase. **care_links** guarda o vínculo, com restrição de unicidade para o par familiar e idoso. **glucose_logs** e **blood_pressure_logs** guardam as medições, sempre com o horário e o **fuso horário**. **medicamentos** e **lembretes** guardam os remédios e seus horários. **alertas** tem uma **chave única** que impede duplicação. Todas as relações com o usuário usam exclusão em **cascata**, então ao excluir a conta, os dados vão junto, atendendo ao direito do titular da LGPD. A tabela `push_subscriptions` guarda uma inscrição por navegador."

**Pontos-chave:** **PK/FK**, **UNIQUE** (par de vínculo, código de vínculo, chave de alerta), **CHECK** (contexto da glicemia e papel), **ON DELETE CASCADE**, **timestamptz**, **RLS ligado nas tabelas**.
**História boa para contar:** o horário das medições aparecia 3 horas adiantado porque a coluna era `timestamp` sem fuso e o app lia como hora local; corrigimos com migração para `timestamptz`. Mostra rigor com dados.
**Cuidado:** `push_subscriptions` ainda não existe no banco (aviso 0.3).

### Slide 13: Diagrama de Fluxo de Acesso (≈ 1 min)
**Fala:** "Este fluxo mostra o caminho do usuário ao abrir o sistema pelo endereço no navegador. A interface carrega, e o sistema verifica se há sessão ativa. Se não houver, o usuário faz login, ou se cadastra, aceitando os termos de uso. Depois de autenticado, o sistema carrega o perfil e **direciona pelo papel**: o paciente vai para sua área, com botões grandes, e o familiar vai para o painel. Um usuário nunca acessa a área do outro perfil."

**Pontos-chave:** **RF07** (direcionar por perfil e bloquear a outra área); sessão persistente (o PIN só é pedido ao reentrar); recuperação de senha por link no e-mail.
**Pergunta provável:** "Como funciona o login do idoso?" → e-mail + **PIN de 4 dígitos**. O Supabase exige senha de pelo menos 6 caracteres, então o app completa o PIN com um sufixo fixo. A segurança conta com o limite de tentativas do Supabase Auth e com a sessão persistente. Assuma que é um **compromisso entre usabilidade e segurança**, e que o modo "senha" também existe.

### Slide 14: Diagrama de Fluxo de Monitoramento e Alertas (≈ 1 min 30 s)
**Fala:** "Este fluxo tem quatro raias: Paciente, Banco de dados, a função `process-alerts` e Familiar. Quando o paciente registra uma medição, o banco a grava e um gatilho compara o valor com as metas. Se estiver fora da faixa, insere um alerta, e o Realtime o publica: o painel do familiar, se estiver aberto, mostra na hora. Em paralelo, a cada 5 minutos o agendador aciona a função, que confere se passou 60 minutos do horário combinado sem medição e, se sim, insere um alerta de atraso com chave única, para não duplicar. A função então busca os alertas ainda não enviados, obtém as inscrições dos familiares vinculados e envia a notificação assinada com VAPID; o service worker exibe e, ao tocar, o familiar abre o painel de alertas."

**Pontos-chave:** **trigger** (reage a INSERT), **Realtime** (WebSocket), **pg_cron** (agendador), **Edge Function**, **idempotência** (chave única; rodar duas vezes não duplica), **60 min de tolerância**, **5 min de intervalo**.
**Perguntas prováveis:** "E se a notificação falhar?" → o alerta já está gravado e aparece no painel; falha de envio não impede registro nem alerta (RNF20). "Garante que o familiar recebeu?" → **não**: o serviço de push aceita a mensagem, mas não garante entrega nem leitura (RFC 8030); por isso o painel é o canal principal.
**Cuidado:** o trecho de service worker/VAPID é a arquitetura-alvo (aviso 0.3).

### Slide 15: Telas do Sistema: Acesso (≈ 40 s)
**Fala:** "Agora as telas, capturadas com dados fictícios. Na **tela de login**, o idoso pode entrar com e-mail e PIN de 4 números ou com senha. No **cadastro**, o usuário escolhe se é paciente ou familiar, informa seus dados e o contato de emergência, que pode preencher depois, e aceita os termos. Na **recuperação de senha**, informa o e-mail e recebe um link de redefinição."

**Dica:** se a banca pedir, mostre o sistema ao vivo (conta fictícia).

### Slide 16: Telas do Sistema: Módulo do Idoso (≈ 1 min)
**Fala:** "O módulo do idoso foi pensado para ser simples. No **Início**, três botões grandes e coloridos: medir glicemia, medir pressão e meus remédios, com os últimos registros abaixo e um botão para ligar ao contato de emergência. O **Histórico** mostra um gráfico dos últimos 30 dias, com a faixa normal em verde, e cartões coloridos: verde é normal, amarelo é atenção e vermelho é fora da faixa, sempre com texto, não só cor. Em **Remédios**, o idoso vê e cadastra os medicamentos e seus horários de lembrete."

**Pontos-chave:** letras e botões grandes (RNF04, RNF08), **cor + texto** (RNF06, acessibilidade), poucos passos (RNF07).

### Slide 17: Telas do Sistema: Módulo do Familiar (≈ 1 min)
**Fala:** "O familiar tem o **Painel** do paciente selecionado, com nome e idade, um campo para vincular outro paciente por código, o aviso de alertas novos, as últimas medições coloridas pelo status, o gráfico dos últimos 14 dias e a lista de alertas. Em **Metas**, define os limites mínimo e máximo de glicemia e de pressão, conforme orientação médica. E em **Relatório**, escolhe 7, 30 ou 90 dias e exporta o PDF para levar à consulta."

**Pontos-chave:** o familiar **lê** as medições (RF19), mas **não as cria nem altera**; só altera metas e remédios.

### Slide 18: Engenharia de Requisitos e Modelagem (≈ 2 min). **Seus termos principais**
**Fala:** "Em **requisitos**, organizamos os **funcionais**, o que o sistema faz, e os **não funcionais**, as propriedades como segurança, usabilidade e desempenho, com base na **ISO/IEC 25010**, que define características de qualidade, e na **ISO/IEC/IEEE 29148**, que orienta como escrever requisitos verificáveis e rastreáveis. Priorizamos pela técnica **MoSCoW**: Essencial, Importante e Desejável. Os **atores** são o Paciente, que realiza medições e gerencia o código de vínculo; o Familiar/Cuidador, que acompanha em tempo real e vê alertas; e os serviços de segundo plano, o `pg_cron` e o Web Push. Entre as **regras de negócio**: o perfil é definido no cadastro, o acesso é restrito por vínculo, os alertas são automáticos e parametrizados por metas configuráveis, e a exclusão da conta é em cascata."

**Números para decorar:** **36 requisitos funcionais (RF01 a RF36)**, **28 não funcionais (RNF01 a RNF28)**, **10 regras de negócio (RN01 a RN10)**, 23 casos de uso rastreados a requisitos (mais o UC24, ainda sem RF próprio).
**Termos:** ver glossário (RF, RNF, regra de negócio, elicitação, MoSCoW, ISO 25010, ISO 29148, ator, rastreabilidade). Atores: *primário* = quem tem objetivo (Paciente, Familiar); *de apoio/secundário* = serviços (pg_cron, Web Push).
**Exemplos de cada tipo (tenha prontos):**
- RF: "O sistema deve gerar automaticamente um alerta quando uma medição estiver fora das metas do paciente" (RF27).
- RNF: "O controle de acesso deve ser aplicado no servidor (RLS), não apenas ocultando botões" (RNF10).
- Regra de negócio: "O vínculo entre familiar e paciente é único para cada par" (RN03).
**Perguntas prováveis:** "Como levantaram os requisitos?" → análise documental dos diagramas, discussão da equipe e a literatura; **não houve elicitação direta com idosos**, então são necessidades *inferidas*, a validar. Assuma isso. "O que é rastreabilidade?" → ligar cada caso de uso aos requisitos que ele realiza (tabela da seção 3.3.5), para saber o que cada requisito sustenta.
**Cuidado:** as anotações deste slide têm texto de outro projeto (0.1).

### Slide 19: Desenvolvimento Incremental e Verificação (≈ 2 min). **Seus termos principais**
**Fala:** "O desenvolvimento foi **iterativo e incremental**, por módulos: primeiro acesso e perfil, depois medições e histórico, depois vínculos e, por fim, lembretes, alertas e relatórios. Cada incremento entrega algo utilizável e é refinado. Adotamos o modelo de **aplicação web progressiva**: acesso direto por URL, com suporte à instalação, sem passar por loja de aplicativos. Para a **verificação**, definimos quatro frentes. **Testes funcionais**: validação de formulários, limites de medição, histórico em ordem cronológica e idempotência dos alertas. **Testes de segurança**: validar as políticas RLS no PostgreSQL, garantindo que o cuidador só acesse pacientes vinculados, testando por interface e por requisição direta à API. **Inspeção de usabilidade e acessibilidade**: contraste, foco de teclado, rótulos e alvos de clique, conforme a WCAG 2.2. E os **aspectos éticos**: usamos apenas dados fictícios nos testes."

**Termos:** prototipação, desenvolvimento incremental (Sommerville), PWA, teste funcional, teste de segurança, RLS, idempotência, inspeção de usabilidade, dados fictícios.
**Os casos de teste (CT01 a CT14)**, se pedirem exemplos: CT03 (alerta só fora da faixa), CT05 (rodar o agendador duas vezes → um único alerta), CT07 (cuidador não vinculado tenta ler outro paciente → acesso negado pela interface *e* pela API), CT08 (encerrar vínculo → acesso cessa), CT12 (PDF só do paciente e período escolhidos), CT14 (WCAG item a item). **Status:** planejados. Se você executar antes da banca, registre o resultado de cada um com print.
**Perguntas prováveis:** "Já testaram?" → diga a verdade (ver 0.3). "Incremental × cascata?" → cascata faz tudo em sequência e entrega no fim; incremental entrega partes funcionais e aprende a cada ciclo. "Por que dados fictícios?" → dados de saúde são sensíveis (LGPD) e não houve participantes humanos.

### Slides 20 e 21: Referências (≈ 20 s)
**Fala:** "Estas são as referências que sustentam o trabalho: diretrizes da SBD e de hipertensão, a LGPD, IBGE, Vigitel, normas ISO, WCAG 2.2, SWEBOK e Sommerville, além de estudos de eficácia de aplicativos de monitoramento. Agradecemos a atenção e ficamos à disposição para perguntas."

**Dica:** esteja pronto para explicar **uma** referência qualquer (ex.: TASMINH4/McManus 2018: automonitoramento da pressão, com ou sem telemonitoramento, ajudou no ajuste de medicação; Hou et al. 2016: apps de celular reduziram a HbA1c no autocuidado do diabetes). **Releia o resumo dessas duas antes da banca**, pois são as que sustentam a ideia de que monitorar por app ajuda.
**Cuidado:** os slides 20 e 21 foram escritos no TCC com data de acesso "20 nov. 2026"; mantenha coerência.

---

## 3. Glossário (domine estes termos)

### Saúde
- **mHealth (saúde móvel):** uso de tecnologias móveis (celular, apps, sensores) para apoiar a saúde. Para a OMS, faz parte da **saúde digital**. No projeto é *apoio informacional*: organiza e mostra dados, não diagnostica.
- **Saúde digital (eHealth):** conceito mais amplo: tecnologias de informação e comunicação aplicadas à saúde, inclusive telemonitoramento e prontuário eletrônico.
- **Telemonitoramento:** acompanhar à distância dados de saúde de um paciente (aqui: o familiar acompanha o idoso de longe).
- **Glicemia:** concentração de glicose no sangue, medida em **mg/dL**. Contextos: **jejum**, **pós-refeição**, **antes de dormir**. Referência padrão do software: 70 a 140 mg/dL.
- **Pressão arterial (PA):** força do sangue nas artérias, em **mmHg**. **Sistólica** (a "máxima", quando o coração contrai) e **diastólica** (a "mínima", quando relaxa). Padrão do software: sistólica 90 a 140, diastólica 60 a 90. Exemplo "120/80".
- **Diabetes mellitus:** doença crônica de glicose elevada. **Hipertensão arterial (HAS):** pressão persistentemente elevada. Ambas são **doenças crônicas não transmissíveis** frequentes em idosos.
- **Hipoglicemia / hiperglicemia:** glicose muito baixa / muito alta. No sistema: alertas `glicemia_baixa` e `glicemia_alta`.
- **Meta clínica individualizada × parâmetro do software × diagnóstico:** meta = valor-alvo definido pelo médico para *aquela* pessoa; parâmetro do software = valor inicial configurável (70 a 140...); diagnóstico = ato médico. O sistema só trabalha com os dois primeiros e **nunca diagnostica**.
- **SBD:** Sociedade Brasileira de Diabetes (diretriz 2026). **Diretriz Brasileira de Hipertensão 2025:** referência da cardiologia. **Vigitel:** inquérito telefônico anual do Ministério da Saúde sobre fatores de risco de doenças crônicas.
- **Autonomia do idoso:** o cuidador apoia sem substituir a pessoa; por isso é o **paciente** quem registra as próprias medições.

### Web e tecnologias
- **Aplicação web:** roda no navegador, acessada por URL, sem instalar.
- **PWA (Progressive Web App):** aplicação web com recursos de "app": **instalar na tela inicial**, abrir em janela própria, **notificações** e uso parcial offline. Três pilares: **manifest**, **service worker** e **HTTPS**.
- **Web App Manifest:** arquivo JSON com nome, ícones, cores, URL inicial e modo de exibição; permite ao navegador oferecer a instalação.
- **Service Worker:** script que roda em segundo plano, intercepta requisições, controla cache e **recebe eventos de push mesmo com a página fechada**.
- **Push API / Web Push:** padrão em que o servidor envia mensagens ao navegador inscrito, via serviço de push do fabricante do navegador (RFC 8030). Entrega **não é garantida**.
- **Notifications API:** exibe o aviso ao usuário; exige **permissão explícita**.
- **VAPID (RFC 8292):** identificação voluntária do servidor de aplicação com chaves, para o Web Push.
- **HTTPS/TLS:** conexão cifrada. Service worker e push **só funcionam em HTTPS**.
- **React Native:** framework (JavaScript/TypeScript) para criar interfaces com componentes nativos; **Expo** é a ferramenta que facilita o desenvolvimento e a publicação; **react-native-web** faz o mesmo código rodar no navegador. É por isso que o ProHealth é um código só para web e celular.
- **TypeScript:** JavaScript com **tipagem estática**; reduz erros.
- **Assincronismo (async/await, Promises):** operações demoradas (rede) não travam a tela; o código "espera" a resposta sem bloquear.
- **HTML semântico:** usar tags com significado (`header`, `nav`, `button`...), importante para leitores de tela.
- **CSS3, Flexbox:** estilo e layout flexível. **Design responsivo:** a interface se adapta ao tamanho da tela (celular ao computador), conceito de Marcotte (2010).
- **Cliente-servidor:** o cliente (navegador) pede, o servidor responde. **REST/RESTful (Fielding, 2000):** estilo de API baseado em recursos, URLs e verbos HTTP (GET, POST, PATCH, DELETE); o Supabase expõe o banco assim (PostgREST).
- **API:** interface pela qual programas conversam. **JSON:** formato de dados em texto.
- **Supabase:** plataforma "backend como serviço" de código aberto sobre **PostgreSQL**: oferece **Auth** (login), **banco com RLS**, **Realtime**, **Edge Functions** e armazenamento.
- **PostgreSQL:** banco de dados relacional de código aberto.
- **Supabase Auth / JWT:** autenticação; o login devolve um **JWT** (token assinado) que o cliente envia a cada requisição; o banco o usa para saber *quem* é o usuário (`auth.uid()`).
- **Chave `anon` × `service_role`:** a `anon` é pública e roda sob as regras do RLS; a `service_role` ignora o RLS e **jamais** pode ir ao cliente (RNF14). A função `process-alerts` roda no servidor com a `service_role`.
- **RLS (Row Level Security):** recurso do PostgreSQL que aplica regras **linha a linha**: mesmo que alguém chame a API direto, o banco só devolve as linhas que a política permite. Exemplo do projeto: o familiar só lê medições de quem tem linha em `care_links`.
- **Trigger (gatilho):** função que o banco executa automaticamente quando ocorre um evento (INSERT numa medição → compara com metas → cria alerta).
- **Realtime:** o banco "empurra" mudanças ao cliente por **WebSocket**; o painel atualiza sem recarregar.
- **Edge Function:** código (Deno/TypeScript) que roda no servidor da Supabase, perto do usuário; aqui, `process-alerts`.
- **pg_cron:** extensão do PostgreSQL que agenda tarefas (estilo cron). Aqui roda a cada 5 minutos (`*/5 * * * *`).
- **Idempotência:** executar a operação 1 vez ou N vezes dá o **mesmo resultado**. O alerta de atraso tem **chave única** (ex.: `medicao_atrasada:glicemia:2026-11-05:08:00`), então rodar o agendador duas vezes não cria dois alertas.
- **UUID:** identificador único universal. **PK/FK:** chave primária / estrangeira. **UNIQUE:** valor não pode repetir. **CHECK:** restrição de valores. **ON DELETE CASCADE:** apagar o "pai" apaga os "filhos".
- **timestamptz:** data/hora **com fuso horário**.
- **Migração:** arquivo versionado que altera a estrutura do banco; permite reproduzir o esquema (RNF28).
- **GitHub Pages:** hospedagem do site estático; a cada envio para a branch `main`, o site é atualizado.
- **Dado fictício / contas de teste:** dados inventados, usados para não expor pessoas reais.

### Segurança, privacidade e ética
- **LGPD (Lei 13.709/2018):** lei geral de proteção de dados pessoais. **Dado pessoal sensível:** inclui **dados de saúde**; exige **consentimento específico e destacado**. **Direitos do titular** (art. 18): acesso, correção, **exclusão** etc. No sistema: aceite de termos e botão de excluir conta (cascata).
- **Minimização:** expor só o necessário; as notificações **não devem mostrar valores clínicos** detalhados (RF32, RNF16).
- **Controle de acesso por vínculo:** só quem o paciente autorizou (via código) enxerga os dados.
- **Senha em hash:** o Supabase não guarda a senha em texto claro (RNF12).

### Usabilidade e acessibilidade
- **WCAG 2.2 (W3C, 2024):** diretrizes de acessibilidade web. Valores que você cita: **contraste ≥ 4,5:1** (3:1 para texto grande); **zoom até 200%** sem perder conteúdo; **alvo de toque ≥ 24×24 px CSS** (critério 2.5.8); **navegação por teclado** com foco visível; **cor não pode ser o único meio** de informação.
- **Projeto Centrado no Ser Humano (ISO 9241-210):** projetar com base nas pessoas que vão usar, com iterações e avaliação.
- **MOLD-US (Wildenbos et al., 2018):** modelo das barreiras do envelhecimento que afetam o uso de apps de saúde (visão, cognição, motricidade, motivação).
- **Usabilidade:** facilidade de aprender e usar. **Acessibilidade:** uso por pessoas com diferentes capacidades.

### Engenharia de Software
- **Requisito:** descrição do serviço que o sistema oferece ou da restrição em que opera (Sommerville).
- **RF (funcional):** o que o sistema **faz**. **RNF (não funcional):** **como** ele se comporta (segurança, usabilidade, desempenho, portabilidade). **Regra de negócio (RN):** regra do domínio que o sistema deve respeitar (ex.: vínculo único).
- **Elicitação:** levantar/descobrir requisitos (entrevistas, documentos, observação).
- **MoSCoW:** priorização (Must, Should, Could, Won't). No projeto, 3 níveis: **E**ssencial, **I**mportante, **D**esejável.
- **ISO/IEC 25010:** modelo de **qualidade de produto de software** (adequação funcional, desempenho, compatibilidade, usabilidade, confiabilidade, segurança, manutenibilidade, portabilidade). Usamos para organizar os RNF.
- **ISO/IEC/IEEE 29148:** processo e boas práticas de **engenharia de requisitos** (requisito claro, verificável, rastreável).
- **SWEBOK v4.0:** guia do conjunto de conhecimentos da engenharia de software (IEEE).
- **Rastreabilidade:** vínculo entre casos de uso e requisitos (e testes).
- **Ator:** papel externo que interage com o sistema (pessoa ou sistema). **Caso de uso:** objetivo do ator com o sistema. **Include:** obrigatório. **Extend:** opcional. **Generalização:** herança entre atores/casos.
- **UML:** linguagem de modelagem. **Diagrama de classes:** estrutura (classes, atributos, métodos, relações). **DER:** modelo do banco. **Diagrama de fluxo (atividades):** sequência de passos e decisões, com raias (swimlanes).
- **Prototipação:** construir versões iniciais para explorar e validar ideias.
- **Desenvolvimento incremental:** o sistema é construído em partes funcionais entregues em sequência; cada incremento é testado e refinado (Sommerville).
- **Arquitetura em camadas:** interface, regras e persistência separadas (RNF26).
- **Teste funcional / de segurança / de usabilidade / inspeção:** verificar comportamento, acesso indevido, e experiência/conformidade com critérios.
- **Pesquisa aplicada, exploratória, descritiva:** aplicada = resolve problema prático; exploratória = aproxima-se do problema; descritiva = descreve características/resultados.

---

## 4. Perguntas que a banca pode fazer, com respostas

### Sobre o problema e o escopo
**1. Qual o problema que vocês resolvem?**
Registros de glicemia e pressão de idosos ficam dispersos (caderno, WhatsApp). O ProHealth centraliza, organiza e compartilha com cuidadores autorizados, com alertas e relatório.

**2. Por que idosos? Eles usam celular?**
Prevalência alta de diabetes e hipertensão (Vigitel) e população idosa crescente (IBGE). O desenho foi pensado para essa barreira: botões e letras grandes, poucos passos, PIN de 4 números, linguagem simples (MOLD-US). Não afirmamos que a interface já foi validada com idosos: isso está previsto como etapa futura.

**3. O sistema diagnostica ou orienta conduta?**
Não. É **apoio informacional**. Os alertas descrevem o fato ("glicemia acima da meta definida"), sem diagnóstico e sem recomendar conduta (RF33). Há aviso visível dizendo que não substitui atendimento profissional (RF36).

**4. Quem define o que é "normal"?**
O familiar define as metas conforme orientação médica. Os valores iniciais (70 a 140; 90 a 140; 60 a 90) são parâmetros do software, não metas clínicas universais (RN10).

**5. Qual a diferença para mySugr, SmartBP etc.?**
Esses apps (citados nas referências) são centrados no próprio usuário. O ProHealth acrescenta o **vínculo autorizado paciente-cuidador**, o painel em tempo real, o alerta de **medição esquecida** e o controle de acesso no banco, tudo em interface simples para idosos. É um protótipo acadêmico, não concorre com produto comercial.

**6. Qual a contribuição acadêmica?**
Aplicar Engenharia de Software (requisitos rastreáveis, modelagem, desenvolvimento incremental, verificação planejada) a um caso de saúde digital sensível, com acessibilidade e privacidade como requisitos de primeira classe.

### Sobre tecnologia
**7. Por que web/PWA e não app nativo?**
Um único código para computador e celular, sem loja de aplicativos (sem aprovação, sem custo de publicação, atualização imediata), acesso por URL, instalação opcional. Limitações que declaramos: push no iOS exige o app adicionado à tela inicial (iOS 16.4+), suporte varia por navegador e o uso offline é restrito.

**8. Vocês usaram React Native mas falam em PWA. Não é contraditório?**
O código é React Native/Expo, que exportamos para web com *react-native-web*; isso nos dá um código só. O conceito PWA descreve o **modelo de entrega** (URL, instalável, sem loja, push pelo padrão da web). No estado atual, o protótipo roda no navegador; **manifest, service worker e Web Push** são a camada PWA que está modelada e prevista como evolução (ver aviso 0.3). Assuma isso com naturalidade.

**9. Por que Supabase?**
Entrega, num serviço só, autenticação, PostgreSQL, RLS, Realtime e funções, o que acelera um TCC e dá segurança no servidor. É código aberto sobre PostgreSQL (portabilidade). Risco: dependência do fornecedor; mitigamos com migrações versionadas no Git.

**10. Como o painel atualiza sozinho?**
**Supabase Realtime** (WebSocket): o front assina as inserções em `glucose_logs`, `blood_pressure_logs` e `alertas` do paciente; ao chegar um INSERT, recarrega os dados.

**11. Como funciona o alerta de medição atrasada?**
O `pg_cron` chama a Edge Function `process-alerts` a cada 5 minutos. Ela lê os horários de cada paciente (fuso de São Paulo), e se passaram 60 minutos do horário sem nenhuma medição daquele tipo (conta medições feitas desde 1 h antes do horário), insere o alerta com **chave única** (idempotente, via `upsert` com `ignoreDuplicates`).

**12. Como evitam alertas duplicados?**
Coluna `chave` com restrição UNIQUE (ex.: `medicao_atrasada:glicemia:data:horario`) e `ON CONFLICT`; rodar a função duas vezes gera um único alerta (RF29/RNF19, teste CT05).

**13. O que acontece sem internet?**
O registro depende de conexão com o servidor. Por serem dados de saúde, a proposta é guardar em cache **só os arquivos da interface**, e não as medições, para nunca mostrar dado desatualizado como atual.

**14. O sistema escala? E o desempenho?**
Para o escopo do TCC (protótipo), sim: PostgreSQL gerenciado, índices (ex.: `alertas` por paciente e data) e consultas por período. Metas de desempenho (telas em até 3 s; alerta em poucos segundos) são **valores-alvo** a medir; só os reportaremos depois da medição (RNF21/22).

**15. Por que o relatório é gerado no cliente?**
Usa `expo-print` para gerar um documento HTML/PDF no dispositivo, só com o paciente e o período escolhidos; evita enviar dados a terceiros.

**16. Como funciona o fuso horário?**
`measured_at` é `timestamptz` (corrigimos uma migração porque antes gravava em UTC sem fuso e a hora aparecia errada em 3 h). A função de atrasos trabalha em America/Sao_Paulo.

### Sobre segurança e privacidade
**17. Como garantem que o cuidador só vê os pacientes dele?**
Com **RLS no PostgreSQL**: a política usa `is_caregiver_of(paciente)`, que checa se existe linha em `care_links` entre o usuário logado e o paciente. Vale para a interface **e** para chamadas diretas à API (teste CT07). Esconder botão não bastaria (RNF10).

**18. O código de vínculo é seguro?**
É um código de 6 caracteres, único, gerado no servidor; o vínculo é criado por uma função que valida o papel (só conta "familiar" vincula) e rejeita código inexistente e vínculo duplicado. O paciente pode encerrar o vínculo. É um mecanismo de autorização simples; limitações: quem souber o código pode se vincular, por isso o paciente deve compartilhá-lo só com quem confia. Possível evolução: expiração do código e aprovação do vínculo pelo paciente.

**19. PIN de 4 dígitos não é fraco?**
É um **compromisso consciente com a usabilidade** do idoso. O Supabase exige senha de 6+ caracteres; completamos o PIN com sufixo fixo. A proteção depende do **limite de tentativas** do Supabase Auth e da **sessão persistente**; há também o modo "senha" para quem preferir. Reconhecemos que é um ponto a reforçar em versão futura.

**20. Como cumprem a LGPD?**
Reconhecemos dados de saúde como **sensíveis**; há **aceite de termos e privacidade** no cadastro (RF02), **finalidade** declarada, **minimização** (notificações sem valores clínicos), **exclusão de conta** com remoção em cascata (art. 18) e acesso restrito por RLS. Nos testes, **apenas dados fictícios**. Não alegamos conformidade jurídica plena: o trabalho aplica os princípios no nível do protótipo.

**21. Onde ficam as chaves/segredos?**
A chave pública (`anon`) vai no cliente por desenho (protegida pelo RLS). A `service_role` e tokens ficam só no servidor (Edge Function/ambiente), nunca no repositório nem no cliente (RNF14).

**22. E se a notificação mostrar dado sensível na tela bloqueada?**
Por isso as mensagens externas devem **minimizar informação clínica** (RNF16); detalhes ficam dentro do painel autenticado.

### Sobre método e validação
**23. Como levantaram os requisitos?**
Análise documental (diagramas, literatura) e discussão da equipe. **Não houve elicitação direta** com idosos/cuidadores; os requisitos são inferidos e serão validados na avaliação com usuários.

**24. Já testaram? Com quem?**
Defina como está no dia. Resposta segura: "Os casos de teste (CT01 a CT14) estão definidos, cobrindo validação de formulários, limites, idempotência dos alertas, RLS por interface e API, relatório e acessibilidade. A execução é manual, com contas fictícias, registrando versão, entrada, resultado esperado, observado e evidência. [Informe aqui quais já executou.]"

**25. Por que não testaram com idosos de verdade?**
Por escopo e prazo, e por tratar dados de saúde: nesta etapa usamos dados fictícios e inspeção por critérios (WCAG 2.2). A avaliação com usuários reais é trabalho futuro e exigiria cuidados éticos adicionais.

**26. Qual a diferença entre RF e RNF? Deem exemplos.**
RF = o que faz (RF27: gerar alerta fora da meta). RNF = como se comporta (RNF10: RLS no servidor). Ver slide 18.

**27. O que é rastreabilidade e por que importa?**
Ligar casos de uso → requisitos (→ testes). Permite saber que nada ficou sem implementação e o impacto de uma mudança.

**28. Por que desenvolvimento incremental?**
Dá para entregar valor cedo, testar e ajustar com baixo risco: acesso e perfil → medições → vínculos → lembretes, alertas e relatórios. Cada módulo depende do anterior.

**29. Que tipo de pesquisa é?**
Aplicada (gera uma solução prática), exploratória e descritiva (explora o problema e descreve os resultados/indicadores).

### Limitações e trabalhos futuros (diga antes que perguntem)
- **Limitações:** PWA completo (manifest, service worker, Web Push) ainda por implementar; SMS não integrado; sem validação com idosos; PIN de 4 dígitos; código de vínculo sem expiração; dependência de internet; é apoio informacional, não dispositivo médico (não integra glicosímetro/aferidor: a entrada é manual).
- **Trabalhos futuros:** concluir o PWA (instalação e Web Push); validação com usuários e profissionais; integração com dispositivos de medição; expiração/aprovação do código de vínculo; SMS; exportar para prontuário; notificações com mais controle (silenciar, horários); avaliação de eficácia clínica.

### Se travar numa pergunta
- "Essa é uma limitação que reconhecemos e está prevista como trabalho futuro."
- "Nosso foco foi X; Y ficou fora do escopo desta etapa."
- Nunca invente número ou resultado. Prefira: "isso será medido; ainda não temos o resultado".

---

## 5. Roteiro de tempo e demonstração

| Bloco | Slides | Tempo |
|---|---|---|
| Abertura, problema e justificativa | 1 a 3 | ≈ 2 min |
| Fundamentação e objetivos | 4 a 6 | ≈ 3 min |
| Tecnologias, segurança e método | 7 e 8 | ≈ 3 min |
| Modelagem (diagramas) | 9 a 14 | ≈ 6 min |
| Telas do sistema (ou demo ao vivo) | 15 a 17 | ≈ 2 min |
| Requisitos e verificação | 18 e 19 | ≈ 4 min |
| Fechamento e referências | 20 e 21 | ≈ 0,5 min |

Se o tempo for curto (ex.: 10 min), **funda** os slides 9 e 10 e os 13 e 14 em um comentário só e priorize 7, 12, 14, 18 e 19.

**Demonstração ao vivo (opcional, 2 min):** abra https://allankennedys.github.io/ProHealth/ , entre com uma conta de **paciente fictícia**, registre uma glicemia **fora da faixa** (ex.: 180) e, em outra janela com a conta do **familiar**, mostre o alerta aparecendo no painel sem recarregar. Tenha as contas prontas, a internet testada e um plano B com os prints (slides 15 a 17).

**Antes da banca (checklist):**
- [ ] Apagar as anotações do outro projeto (slides 8 a 14, 18 e 19) e a frase de "reabilitação" (slide 3).
- [ ] Conferir os números do slide 4 nas fontes (56%, 31,4%, 60,2%).
- [ ] Decidir e ensaiar como falar de PWA/Web Push (seção 0.3).
- [ ] Executar ao menos alguns casos de teste (CT01, CT03, CT05, CT07) e guardar evidência.
- [ ] Ensaiar o tempo em voz alta; decorar os números: 36 RF, 28 RNF, 10 RN, 60 min / 5 min, 70 a 140, 90 a 140, 60 a 90.

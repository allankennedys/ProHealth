# Ajustes do TCC para PWA (texto pronto para colar)

Cada bloco diz **onde** colar e se **substitui** ou **acrescenta**. Trechos entre [colchetes] dependem de decisão ou execução de vocês. Não afirmem como feito o que ainda não foi testado.

---

## 1.1 Problema de pesquisa e justificativa — ACRESCENTAR ao final do 3º parágrafo ("O ProHealth é delimitado como apoio informacional...")

O ProHealth é concebido como aplicação web progressiva (PWA), acessada pelo navegador por meio de uma URL e passível de instalação na tela inicial do dispositivo, sem distribuição por loja de aplicativos.

---

## 2.5 Saúde digital e telemonitoramento — SUBSTITUIR o 3º parágrafo ("Salvar uma medição, atualizar um painel...")

Salvar uma medição, atualizar um painel e entregar uma notificação são eventos diferentes. Em aplicações web, a notificação externa depende da Push API, que permite ao servidor enviar mensagens a um service worker do navegador, e da Notifications API, que exibe o aviso ao usuário (MOZILLA, 2026c; W3C, 2025a). O envio passa por um serviço de push mantido pelo fabricante do navegador, e o protocolo prevê que a mensagem seja aceita para entrega, sem garantir que seja recebida (THOMSON; DAMARAJU; ELLEHAUS, 2016). Além disso, o aviso só pode ser exibido se o usuário conceder permissão explícita, o que o navegador solicita mediante gesto do usuário (MOZILLA, 2026a). Portanto, aceitação pelo serviço não comprova recebimento nem leitura. No projeto, indisponibilidade de conexão e permissões negadas devem ser consideradas ao avaliar alertas, e o painel atualizado em tempo real é mantido como canal principal de consulta. A existência de notificações não autoriza anunciar vigilância contínua ou resposta garantida.

> Obs.: o 1º parágrafo ("mHealth envolve o uso de tecnologias móveis") pode ficar; mHealth continua sendo o conceito. Só tirar o Expo.

---

## 2.7 Aplicações web e tecnologias usuais — SUBSTITUIR o 4º parágrafo ("Há uma definição pendente...") e ACRESCENTAR a subseção 2.7.1

**No lugar do parágrafo "Há uma definição pendente":**

Para as notificações, adota-se o padrão de push da plataforma web em vez de serviços específicos de aplicativos móveis. O Web Push, descrito na RFC 8030, e a identificação voluntária do servidor de aplicação por chaves VAPID, descrita na RFC 8292, permitem ao servidor enviar mensagens ao navegador inscrito (THOMSON; DAMARAJU; ELLEHAUS, 2016; THOMSON; BEVERLOO, 2017). A entrega continua dependendo do navegador, do sistema e da permissão do usuário, e será verificada apenas nos ambientes testados.

**2.7.1 Aplicações web progressivas (PWA)** *(subseção nova)*

Aplicações web progressivas são aplicações web que utilizam recursos do navegador para oferecer experiência semelhante à de um aplicativo, como instalação na tela inicial, execução em janela própria e envio de notificações (MOZILLA, 2026b). Três componentes sustentam essa abordagem. O primeiro é o *web app manifest*, arquivo JSON que informa nome, ícones, cores, URL inicial e modo de exibição, permitindo que o navegador ofereça a instalação (W3C, 2025c). O segundo é o *service worker*, script executado em segundo plano que intercepta requisições, controla o uso de cache e recebe eventos de push, mesmo com a página fechada (W3C, 2025b). O terceiro é a exigência de contexto seguro: service workers e a Push API só funcionam sobre HTTPS (MOZILLA, 2026d).

Para o ProHealth, esse modelo evita a distribuição por lojas e mantém um único código para computador e celular. Há limitações a declarar. No iOS e iPadOS, o recebimento de push em aplicações web exige que a aplicação tenha sido adicionada à tela inicial, a partir da versão 16.4 (WEBKIT, 2023). Além disso, o suporte a recursos varia entre navegadores, e o uso offline é restrito: por se tratar de dados de saúde, propõe-se armazenar em cache apenas os arquivos da interface, e não as medições, para evitar que dados desatualizados sejam apresentados como atuais.

---

## 2.8 Segurança e privacidade — AJUSTE em uma frase

Trocar "mensagens podem aparecer em telas bloqueadas" por:

mensagens podem aparecer na tela bloqueada ou na central de notificações do sistema, mesmo com a aplicação fechada.

---

## 3.4 Prototipação e desenvolvimento incremental — SUBSTITUIR o último parágrafo ("As tecnologias citadas nos diagramas...")

As tecnologias citadas nos diagramas serão tratadas como planejadas até confirmação. Entre elas estão o manifest, o service worker e o Web Push, que caracterizam a aplicação como PWA. A equipe também deverá identificar as ferramentas de gráficos e geração de PDF e a distribuição efetiva entre interface web, serviços de dados e a função de alertas.

> Para o comentário do orientador sobre Somerville e o método: citem SOMMERVILLE (2018) no capítulo de processos de software (desenvolvimento incremental) e descrevam, em 2 ou 3 frases, o ciclo que usaram de fato. Posso redigir isso se vocês me passarem como foi a prática (quantas iterações, o que veio em cada uma).

---

## 3.5 Testes funcionais e proteção dos dados — SUBSTITUIR o 3º parágrafo ("Nos avisos, criação, exibição...") e ACRESCENTAR a tabela de casos

**Parágrafo substituto:**

Nos avisos, criação, exibição, envio, recebimento e leitura serão tratados separadamente. Execuções repetidas do agendador deverão ser observadas para identificar duplicações. O recebimento será comprovado apenas nos navegadores e sistemas efetivamente disponíveis, com a permissão de notificação concedida e a aplicação instalada ou não conforme o caso. Não se inferirá entrega a partir da simples aceitação do envio pelo serviço de push (THOMSON; DAMARAJU; ELLEHAUS, 2016).

**Para o comentário "quais e como os testes foram feitos?" — inserir logo após o 1º parágrafo da 3.5 (casos planejados; trocar para "executados" só após rodar):**

Os casos de teste planejados são apresentados no Quadro X. Cada caso será executado manualmente, com contas fictícias, e registrado com versão, entrada, resultado esperado, resultado observado e evidência (captura de tela ou consulta ao banco).

| ID | Requisito | Procedimento | Resultado esperado |
|---|---|---|---|
| CT01 | RF13, RF15 | Registrar glicemia com valor válido, vazio e negativo | Válido é salvo e confirmado; os demais são recusados com mensagem |
| CT02 | RF14 | Registrar pressão sem a diastólica | Registro recusado; nada é gravado |
| CT03 | RF27 | Registrar glicemia abaixo, igual e acima dos limites | Alerta só nos valores fora da faixa |
| CT04 | RF27 | Pressão com só a sistólica fora da meta, depois só a diastólica | Alerta nos dois casos |
| CT05 | RF28, RF29 | Aguardar 60 min sem medição e rodar o agendador duas vezes | Um único alerta de atraso |
| CT06 | RF09 | Vincular com código válido, inválido e repetido | Só o válido cria vínculo; os outros mostram erro |
| CT07 | RNF10, RNF11 | Com um cuidador não vinculado, consultar medições de outro paciente pela interface e por requisição direta à API | Acesso negado nos dois caminhos |
| CT08 | RF12 | Encerrar o vínculo e tentar consultar o paciente | Acesso deixa de ser permitido |
| CT09 | RF30 | Painel do cuidador aberto, paciente registra valor fora da meta | Alerta aparece sem recarregar a página |
| CT10 | RF32 | Conceder permissão, gerar alerta com a aba fechada | [Notificação recebida / não recebida], registrando navegador e sistema |
| CT11 | RF32 | Negar permissão de notificação, gerar alerta | Alerta continua no painel; sistema não falha |
| CT12 | RF34 | Gerar PDF de um período | Contém só o paciente e o período escolhidos |
| CT13 | PWA | Instalar na tela inicial e abrir | Abre em janela própria com o nome e o ícone definidos |
| CT14 | RNF01–04 | Verificar contraste, zoom 200%, teclado e tamanho dos alvos | Conforme os critérios da WCAG 2.2, item a item |

---

## Referências — REMOVER e ACRESCENTAR

**Remover:** EXPO. Push notifications troubleshooting and FAQ. (2026).

**Acrescentar** (conferir os links e a data de acesso antes de entregar; usei 25 nov. 2026, ajuste para a data real em que abrirem cada página):

MOZILLA. Notifications API. *MDN Web Docs*, 2026a. Disponível em: https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API. Acesso em: 25 nov. 2026.

MOZILLA. Progressive web apps. *MDN Web Docs*, 2026b. Disponível em: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps. Acesso em: 25 nov. 2026.

MOZILLA. Push API. *MDN Web Docs*, 2026c. Disponível em: https://developer.mozilla.org/en-US/docs/Web/API/Push_API. Acesso em: 25 nov. 2026.

MOZILLA. Service Worker API. *MDN Web Docs*, 2026d. Disponível em: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API. Acesso em: 25 nov. 2026.

THOMSON, M.; DAMARAJU, E.; ELLEHAUS, M. *RFC 8030: Generic Event Delivery Using HTTP Push*. IETF, 2016. Disponível em: https://www.rfc-editor.org/rfc/rfc8030. Acesso em: 25 nov. 2026.

THOMSON, M.; BEVERLOO, P. *RFC 8292: Voluntary Application Server Identification (VAPID) for Web Push*. IETF, 2017. Disponível em: https://www.rfc-editor.org/rfc/rfc8292. Acesso em: 25 nov. 2026.

WORLD WIDE WEB CONSORTIUM (W3C). *Push API*. W3C Working Draft, 2025a. Disponível em: https://www.w3.org/TR/push-api/. Acesso em: 25 nov. 2026.

WORLD WIDE WEB CONSORTIUM (W3C). *Service Workers*. W3C, 2025b. Disponível em: https://www.w3.org/TR/service-workers/. Acesso em: 25 nov. 2026.

WORLD WIDE WEB CONSORTIUM (W3C). *Web Application Manifest*. W3C, 2025c. Disponível em: https://www.w3.org/TR/appmanifest/. Acesso em: 25 nov. 2026.

WEBKIT. Web Push for Web Apps on iOS and iPadOS. *WebKit Blog*, 2023. Disponível em: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/. Acesso em: 25 nov. 2026.

SOMMERVILLE, Ian. *Engenharia de software*. 10. ed. São Paulo: Pearson, 2018.

ISO/IEC. *ISO/IEC 25010:2011*. Geneva: ISO/IEC, 2011.

ISO/IEC/IEEE. *ISO/IEC/IEEE 29148:2018*. Geneva: ISO/IEC/IEEE, 2018.

> Aviso: as datas das versões do W3C/MDN mudam. Abram cada link, confirmem título, ano e a data de acesso, e corrijam se necessário. Não consegui abrir esses links daqui, então são os títulos e endereços que conheço.

---

## Ajustes nos diagramas — FEITOS em 25/11 (versão app guardada em docs/diagramas-versao-app-20261125)

- 01 Casos de uso (usuários): novo UC24 "Ativar notificações no navegador" (Usuário: paciente e familiar).
- 02 Casos de uso (alertas): ator "Serviço de push do navegador (Web Push)"; UC23 "Enviar notificação (Web Push)"; UC24 ligado ao Familiar e ao serviço de push.
- 03 Classes: sai `tokenPush` do Usuario; entra a classe InscricaoPush (1 usuário → 0..* inscrições, uma por navegador); `ativarNotificacoes()`; ServicoAlertas `enviarWebPush(a)`.
- 04 ER: sai `expo_push_token` de profiles; entra a tabela `push_subscriptions` (endpoint UQ, p256dh, auth, user_agent). Tabela em vez de coluna porque o mesmo usuário pode ativar no celular e no computador.
- 05 Fluxo de acesso: início pelo endereço no navegador ou ícone instalado; passo "Carregar a interface (rede ou cache do service worker)".
- 06 Fluxo de alertas: inscrições Web Push, envio assinado com VAPID, service worker exibe a notificação, toque abre o painel; painel em tempo real só com a página aberta.
- Falta nos requisitos: um RF para o UC24 (ativar/desativar notificações por navegador) e a pendência 1 do requisitos.md (canal de notificação = Web Push).

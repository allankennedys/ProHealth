# 3.3 Requisitos do sistema

> Texto para inserir no TCC (seção "Requisitos e modelagem"). Usa a plataforma **web** como canal de acesso, conforme o título do trabalho. Os identificadores UCxx referem-se aos diagramas de casos de uso (figuras 01 e 02); os nomes de tabelas referem-se ao modelo entidade-relacionamento (figura 04).

## 3.3.1 Fundamentação e método de elicitação

Requisitos são descrições dos serviços que o sistema deve oferecer e das restrições sob as quais deve operar (SOMMERVILLE, 2018). Seguindo essa classificação, dividem-se em **requisitos funcionais (RF)**, que descrevem o que o sistema faz em resposta a entradas e situações específicas, e **requisitos não funcionais (RNF)**, que descrevem propriedades e restrições do sistema como um todo, como segurança, usabilidade e desempenho. Os RNF foram organizados segundo as características de qualidade da ISO/IEC 25010 (ISO/IEC, 2011), e a redação de cada requisito busca ser verificável, não ambígua e rastreável, conforme as boas práticas da ISO/IEC/IEEE 29148 (ISO/IEC/IEEE, 2018).

Os requisitos foram levantados por **análise documental** dos diagramas de casos de uso, de classes, do modelo entidade-relacionamento e dos fluxos de acesso e de monitoramento, e por discussão interna da equipe, complementadas pela literatura apresentada na seção 2. Não houve elicitação direta com idosos ou cuidadores nesta etapa; portanto, os requisitos representam necessidades inferidas, a serem validadas na avaliação com usuários (seção 3.6).

**Atores.** *Paciente* (pessoa idosa que registra as próprias medições); *Familiar/Cuidador* (acompanha pacientes que o autorizaram por meio de vínculo); *Agendador* (rotina `pg_cron` que verifica medições atrasadas); *Serviço de notificações* (serviço externo de entrega de avisos).

**Prioridade** (MoSCoW): **E** = essencial; **I** = importante; **D** = desejável.

---

## 3.3.2 Requisitos funcionais

### Acesso e conta

| ID | Requisito | Prior. | UC |
|---|---|---|---|
| RF01 | O sistema deve permitir o cadastro de conta informando nome completo, e-mail, senha e perfil (paciente ou familiar/cuidador). | E | UC01 |
| RF02 | O sistema deve exigir, no cadastro, o aceite dos termos de uso e da política de privacidade, registrando o aceite no perfil do usuário. O aceite do uso de recursos de IA, quando existir, deve ser solicitado separadamente. | E | UC07 |
| RF03 | O sistema deve autenticar o usuário por e-mail e senha e manter a sessão ativa até o encerramento voluntário ou a expiração. | E | UC02 |
| RF04 | O sistema deve permitir a recuperação de acesso por link de redefinição de senha enviado ao e-mail cadastrado. | E | UC03 |
| RF05 | O sistema deve permitir ao usuário editar seus dados de perfil (nome, data de nascimento, telefone). | I | UC04 |
| RF06 | O sistema deve permitir ao usuário excluir a própria conta, removendo também os dados associados a ela. | I | UC05 |
| RF07 | O sistema deve direcionar o usuário, após o login, à área correspondente ao seu perfil (paciente ou familiar/cuidador), impedindo o acesso às funções do outro perfil. | E | UC02 |

### Vínculo de cuidado

| ID | Requisito | Prior. | UC |
|---|---|---|---|
| RF08 | O sistema deve gerar, para cada paciente, um código de vínculo único e permitir que ele o consulte. | E | UC13 |
| RF09 | O sistema deve permitir que o familiar/cuidador se vincule a um paciente informando o código de vínculo, rejeitando códigos inexistentes e vínculos duplicados. | E | UC14 |
| RF10 | O sistema deve permitir que um familiar/cuidador acompanhe vários pacientes e que um paciente tenha vários vínculos. | E | UC14, UC15 |
| RF11 | O sistema deve permitir ao familiar/cuidador selecionar o paciente acompanhado e exibir, em todas as telas de consulta, a identificação do paciente selecionado. | E | UC15 |
| RF12 | O sistema deve permitir que o paciente consulte quem está vinculado a ele e encerre um vínculo. O familiar/cuidador também deve poder desfazer seu próprio vínculo. | E | UC05, UC13 |

### Medições

| ID | Requisito | Prior. | UC |
|---|---|---|---|
| RF13 | O sistema deve permitir ao paciente registrar uma glicemia informando valor (mg/dL), contexto (jejum, pós-refeição ou antes de dormir), data e hora. | E | UC08 |
| RF14 | O sistema deve permitir ao paciente registrar a pressão arterial informando sistólica e diastólica (mmHg), data e hora, preservando os dois valores no mesmo registro. | E | UC09 |
| RF15 | O sistema deve validar os dados da medição (campos obrigatórios, valores numéricos positivos, faixas fisiologicamente plausíveis) e indicar o erro de forma clara, sem salvar o registro inválido. | E | UC08, UC09 |
| RF16 | O sistema deve confirmar visualmente o salvamento da medição e associá-la sempre ao paciente titular. | E | UC08, UC09 |
| RF17 | O sistema deve exibir o histórico de medições em ordem cronológica, com filtro por tipo e por período. | E | UC10 |
| RF18 | O sistema deve exibir a evolução das medições em gráficos, acompanhados de alternativa textual com datas e valores. | I | UC10 |
| RF19 | O sistema deve permitir ao familiar/cuidador consultar o painel e o histórico do paciente selecionado, somente para leitura das medições. | E | UC16 |

### Medicamentos e lembretes

| ID | Requisito | Prior. | UC |
|---|---|---|---|
| RF20 | O sistema deve permitir cadastrar, editar e excluir medicamentos (nome e dosagem) de um paciente. | I | UC06 |
| RF21 | O sistema deve permitir associar a cada medicamento um ou mais horários de lembrete, com opção de repetição. | I | UC06 |
| RF22 | O sistema deve permitir ao paciente definir os horários em que costuma medir glicemia e pressão arterial, usados para lembretes e para a detecção de medição atrasada. | E | UC11 |
| RF23 | O sistema deve exibir lembretes de medição e de medicamento nos horários configurados. | I | UC11 |

### Metas de saúde

| ID | Requisito | Prior. | UC |
|---|---|---|---|
| RF24 | O sistema deve armazenar, por paciente, metas individualizadas: glicemia mínima e máxima, pressão sistólica mínima e máxima e pressão diastólica mínima e máxima. | E | UC17 |
| RF25 | O sistema deve permitir ao familiar/cuidador vinculado definir e alterar as metas do paciente, e ao paciente consultá-las. | E | UC17 |
| RF26 | O sistema deve iniciar cada paciente com metas padrão configuráveis (glicemia 70–140 mg/dL; sistólica 90–140 mmHg; diastólica 60–90 mmHg), apresentadas como parâmetros iniciais do software e não como metas clínicas universais. | E | UC17 |

### Alertas e notificações

| ID | Requisito | Prior. | UC |
|---|---|---|---|
| RF27 | O sistema deve gerar automaticamente um alerta quando uma medição registrada estiver fora das metas do paciente. Na pressão arterial, basta que um dos componentes (sistólica ou diastólica) saia da faixa. | E | UC21 |
| RF28 | O sistema deve gerar um alerta de medição atrasada quando decorrerem 60 minutos após um horário de medição configurado sem registro correspondente, verificando essa condição a cada 5 minutos. | E | UC22 |
| RF29 | O sistema deve evitar alertas duplicados para a mesma ocorrência, mesmo se a rotina de verificação for executada mais de uma vez. | E | UC22 |
| RF30 | O sistema deve exibir ao familiar/cuidador, no painel e em tempo real, os alertas dos pacientes vinculados, com tipo, mensagem e data. | E | UC19 |
| RF31 | O sistema deve permitir marcar alertas como lidos, preservando o histórico de alertas. | I | UC20 |
| RF32 | O sistema deve enviar notificação aos familiares/cuidadores vinculados quando um alerta for gerado, registrando se o envio foi realizado, sem inferir recebimento ou leitura. As notificações não devem expor valores clínicos detalhados. | I | UC23 |
| RF33 | O sistema deve redigir os alertas como informação sobre o fato observado (ex.: "glicemia acima da meta definida"), sem conclusão diagnóstica e sem orientar conduta clínica. | E | UC21 |

### Relatórios e emergência

| ID | Requisito | Prior. | UC |
|---|---|---|---|
| RF34 | O sistema deve gerar relatório em PDF das medições do paciente selecionado para um período escolhido, contendo identificação do paciente, valores, contexto, datas e metas vigentes. | I | UC18 |
| RF35 | O sistema deve permitir ao paciente cadastrar um contato de emergência (nome, telefone, e-mail) e acioná-lo, por meio de ligação ou mensagem, a partir da interface. | I | UC12 |
| RF36 | O sistema deve exibir, de forma visível, aviso de que é apoio informacional e não substitui diagnóstico, prescrição ou atendimento profissional. | E | UC07 |

---

## 3.3.3 Regras de negócio

| ID | Regra |
|---|---|
| RN01 | O perfil de uma conta é *paciente* ou *familiar/cuidador*, e é definido no cadastro. |
| RN02 | Cada medição pertence a um único paciente titular, e só o próprio titular pode criá-la. |
| RN03 | O vínculo entre familiar/cuidador e paciente é único para cada par (não pode se repetir). |
| RN04 | O familiar/cuidador só acessa dados de pacientes com vínculo existente; o acesso cessa com o encerramento do vínculo. |
| RN05 | Um alerta pertence ao paciente que originou a medição ou o atraso e só é visível aos seus vinculados. |
| RN06 | Uma medição de glicemia está fora da meta quando o valor é menor que o mínimo ou maior que o máximo do paciente. |
| RN07 | Uma medição de pressão está fora da meta quando sistólica **ou** diastólica excede os limites do paciente. |
| RN08 | Há atraso quando passam 60 minutos de um horário configurado sem medição do tipo correspondente no mesmo dia. |
| RN09 | A exclusão de uma conta remove em cascata seus perfis, vínculos, medições, medicamentos, lembretes e alertas. |
| RN10 | Os limites padrão (RF26) são parâmetros iniciais do software; metas terapêuticas devem ser definidas conforme orientação profissional (ALMEIDA-PITITTO et al., 2026; BRANDÃO et al., 2025). |

---

## 3.3.4 Requisitos não funcionais

### Usabilidade e acessibilidade (ISO/IEC 25010: usabilidade)

| ID | Requisito | Verificação |
|---|---|---|
| RNF01 | Texto com contraste mínimo de 4,5:1 (3:1 para texto grande), conforme WCAG 2.2 (W3C, 2024). | Ferramenta de contraste + inspeção |
| RNF02 | Interface utilizável com ampliação de texto até 200% sem perda de conteúdo ou função. | Teste manual |
| RNF03 | Todas as funções devem ser operáveis por teclado, com foco visível. | Teste manual |
| RNF04 | Alvos de toque/clique de no mínimo 24×24 px CSS (WCAG 2.2, critério 2.5.8), recomendando-se tamanho maior nas ações principais. | Inspeção |
| RNF05 | Campos com rótulo explícito, unidade visível e mensagens de erro que indiquem como corrigir. | Inspeção |
| RNF06 | O significado dos alertas não pode depender só de cor; deve haver texto ou ícone associado. | Inspeção |
| RNF07 | Registrar uma medição deve ser possível em poucos passos a partir da tela inicial, e o paciente selecionado deve estar sempre identificado. | Observação de tarefas |
| RNF08 | Linguagem simples, sem jargão clínico nas telas voltadas ao paciente. | Revisão |

### Segurança e privacidade (ISO/IEC 25010: segurança)

| ID | Requisito | Verificação |
|---|---|---|
| RNF09 | Os dados de saúde são dados pessoais sensíveis, tratados conforme a LGPD (BRASIL, 2018), com consentimento específico e destacado para a finalidade. | Revisão documental |
| RNF10 | O controle de acesso deve ser aplicado no servidor (políticas de segurança em nível de linha, RLS, no PostgreSQL), e não apenas ocultando botões. Deve cobrir leitura, escrita e exportação (SUPABASE, [s.d.]). | Testes com contas distintas |
| RNF11 | Um usuário só lê/altera os próprios dados; o familiar/cuidador só lê os dados de pacientes vinculados. | Testes com contas distintas |
| RNF12 | As senhas não devem ser armazenadas em texto claro; a autenticação é delegada ao Supabase Auth. | Revisão de arquitetura |
| RNF13 | Toda comunicação cliente–servidor deve usar HTTPS/TLS. | Inspeção |
| RNF14 | Chaves secretas (service role, tokens) não podem estar no código cliente nem no repositório. | Revisão de código |
| RNF15 | O titular deve poder excluir a conta e seus dados (direito do titular, LGPD art. 18). | Teste funcional |
| RNF16 | Notificações e relatórios devem minimizar informações clínicas expostas fora da aplicação. | Revisão |

### Confiabilidade e integridade (ISO/IEC 25010: confiabilidade)

| ID | Requisito | Verificação |
|---|---|---|
| RNF17 | A unidade, o valor e o horário da medição devem permanecer associados e persistidos juntos; data/hora com fuso horário. | Teste de dados |
| RNF18 | Restrições de integridade no banco: chaves estrangeiras, unicidade de código de vínculo, de par de vínculo e de chave de alerta, e CHECK para contextos e perfis. | Revisão do esquema |
| RNF19 | A rotina de alertas deve ser idempotente: executar duas vezes não gera alertas repetidos. | Teste repetido |
| RNF20 | Falhas no envio de notificação não podem impedir o registro da medição nem a criação do alerta no painel. | Teste de falha |

### Desempenho (ISO/IEC 25010: eficiência de desempenho)

| ID | Requisito | Verificação |
|---|---|---|
| RNF21 | As telas principais devem carregar em até 3 s em conexão banda larga comum (valor-alvo a ser medido; resultados só serão relatados após execução). | Medição |
| RNF22 | Um novo alerta deve aparecer no painel do familiar/cuidador com a tela aberta em poucos segundos (tempo real), e a verificação de atraso deve rodar a cada 5 minutos. | Medição |

### Compatibilidade e portabilidade

| ID | Requisito | Verificação |
|---|---|---|
| RNF23 | O sistema deve funcionar nas versões atuais de Chrome, Firefox, Edge e Safari. | Testes em navegadores |
| RNF24 | A interface deve ser responsiva, de celular a computador, sem rolagem horizontal. | Testes em tamanhos de tela |
| RNF25 | Não é requisito instalar aplicativo; o acesso é por navegador, via URL. | — |

### Manutenibilidade e arquitetura

| ID | Requisito | Verificação |
|---|---|---|
| RNF26 | Arquitetura em camadas: interface, regras de alerta/autorização e persistência separadas (Supabase: Auth, PostgreSQL, Realtime, funções e `pg_cron`). | Revisão de arquitetura |
| RNF27 | Metas e horários devem ser dados configuráveis, sem valores fixos no código. | Revisão de código |
| RNF28 | Esquema do banco versionado em migrações, e código em repositório Git. | Inspeção do repositório |

---

## 3.3.5 Rastreabilidade (casos de uso → requisitos)

| Caso de uso | Requisitos |
|---|---|
| UC01 Cadastrar conta | RF01, RF02, RF07 |
| UC02 Autenticar-se | RF03, RF07 |
| UC03 Recuperar acesso | RF04 |
| UC04 Editar perfil | RF05 |
| UC05 Configurar privacidade | RF06, RF12 |
| UC06 Gerenciar remédios e lembretes | RF20, RF21 |
| UC07 Aceitar termos | RF02, RF36 |
| UC08 Registrar glicemia | RF13, RF15, RF16 |
| UC09 Registrar pressão arterial | RF14, RF15, RF16 |
| UC10 Consultar histórico e gráficos | RF17, RF18 |
| UC11 Receber lembretes | RF22, RF23 |
| UC12 Acionar contato de emergência | RF35 |
| UC13 Consultar código de vínculo | RF08, RF12 |
| UC14 Vincular paciente por código | RF09, RF10 |
| UC15 Selecionar paciente acompanhado | RF10, RF11 |
| UC16 Acompanhar painel do paciente | RF19 |
| UC17 Definir metas de saúde | RF24, RF25, RF26 |
| UC18 Gerar relatório em PDF | RF34 |
| UC19 Visualizar alertas | RF30 |
| UC20 Marcar alerta como lido | RF31 |
| UC21 Gerar alerta | RF27, RF33 |
| UC22 Detectar medição atrasada | RF28, RF29 |
| UC23 Enviar notificação | RF32 |

## 3.3.6 Pontos em aberto (a decidir/registrar no texto)

1. **Canal de notificação na versão web.** Os diagramas citam Expo Push, que é voltado a aplicativos móveis. Para a versão web, o RF32 vale como "notificação" em geral; é preciso definir se será Web Push (navegador) ou apenas o alerta no painel em tempo real (RF30). Os diagramas 02 e 06 devem ser atualizados conforme a decisão.
2. **RF12 (encerrar vínculo)**: o fluxo está só implícito nos diagramas (UC05/UC13); vale incluir um caso de uso explícito.
3. **RF02 (aceite de IA)** aparece no ER (`aceitou_uso_ia`) mas sem caso de uso próprio.
4. **Metas padrão (RF26)**: o texto da seção 2 já alerta que são parâmetros do software; manter essa linguagem aqui.
5. **Os valores-alvo de desempenho (RNF21/22)** só devem aparecer como resultado após medição, como diz a seção 3.5.

## Referências para esta seção

ALMEIDA-PITITTO, B. de et al. (já na lista do TCC).
BRANDÃO, A. A. et al. (já na lista do TCC).
BRASIL. Lei nº 13.709/2018 (já na lista do TCC).
INTERNATIONAL ORGANIZATION FOR STANDARDIZATION; INTERNATIONAL ELECTROTECHNICAL COMMISSION. **ISO/IEC 25010:2011**: systems and software engineering: systems and software quality requirements and evaluation (SQuaRE): system and software quality models. Geneva: ISO/IEC, 2011.
INTERNATIONAL ORGANIZATION FOR STANDARDIZATION; INTERNATIONAL ELECTROTECHNICAL COMMISSION; INSTITUTE OF ELECTRICAL AND ELECTRONICS ENGINEERS. **ISO/IEC/IEEE 29148:2018**: systems and software engineering: life cycle processes: requirements engineering. Geneva: ISO/IEC/IEEE, 2018.
SOMMERVILLE, Ian. **Engenharia de software**. 10. ed. São Paulo: Pearson, 2018. (cap. 4, Engenharia de requisitos)
SUPABASE (já na lista do TCC).
W3C, WCAG 2.2 (já na lista do TCC).

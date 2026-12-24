# Avaliação de fluxos, casos de uso e usabilidade

Data: 24/12/2026 · Protótipo das propostas: https://claude.ai/artifact/LpMbfpGLvxkzETJHjr45UU

## Como foi feito

- Leitura do código (App, portal da cliente, avisos, links, regras do Firestore).
- App rodando localmente com emuladores do Firebase e dados fictícios, em celular (390x844) e computador (1366x850).
- Marcas: **[visto]** = reproduzido na tela; **[código]** = concluído pela leitura, sem reproduzir.
- **Não testado:** app Android, iPhone, notificações push reais, envio pelo WhatsApp, PDF, fotos com medições, e nenhuma usuária real.

## Veredito

Visual consistente e bom. O portal da cliente é o ponto mais forte. A intuitividade cai no uso diário da profissional: não dá para corrigir o que foi lançado, exclusões são imediatas, há perda de dados sem aviso e a agenda não trata horário e duração como centro.

## Casos de uso

### Profissional

| Caso de uso | Situação | Principal problema |
|---|---|---|
| Criar conta / entrar | Parcial | Sem "esqueci a senha"; erro genérico [código] |
| Configurar a clínica | Funciona | Só se descobre que o WhatsApp é obrigatório ao tentar gerar o link [código] |
| Cadastrar serviço | Parcial | Não edita nome nem preço; sem duração [código] |
| Cadastrar/editar cliente | Funciona | Formulário longo; duplicatas não são avisadas [código] |
| Excluir cliente | Arriscado | Sem confirmação; ficha, fotos e links continuam no banco [código] |
| Marcar atendimento | Parcial | Horário opcional, sem aviso de conflito [código] |
| Editar / remarcar atendimento | **Não existe** | Só excluir e criar de novo [código] |
| Cancelar / registrar falta | **Não existe** | Só excluir [código] |
| Aprovar pedido de horário | Parcial | Aprova sem definir hora [código] |
| Bloquear horários | Parcial | Sem intervalo de datas (férias); sem horário de funcionamento [código] |
| Preencher anamnese | Arriscado | Alterações se perdem ao fechar [visto] |
| Registrar sessão | Arriscado | Campos vazios viram dados [visto] |
| Editar sessão registrada | **Não existe** | Só excluir [código] |
| Ver evolução em gráficos | Funciona | Cartões vazios e altos com menos de 2 sessões [visto] |
| Enviar links | Parcial | Botões só com ícone; sem status de enviado/respondido [visto] |
| Criar avisos | Funciona | Contagem de destinatárias enganosa [código] |
| Ver faturamento | Mínimo | Só o previsto do dia e do dia selecionado [visto] |

### Cliente

| Caso de uso | Situação | Principal problema |
|---|---|---|
| Pedir primeiro horário | Bom | Aceita período de hoje que já passou [código] |
| Acompanhar/cancelar pedido | **Não existe** | Depende do WhatsApp manual [código] |
| Responder anamnese | Bom | 13+ passos; pergunta gestação a todas as pessoas [visto/código] |
| Dar feedback | Parcial | Convite de instalar o app cobre as perguntas [visto] |
| Autorizar imagem | Bom | — |
| Ver evolução | Bom | Página mais larga que a tela em 390 px [visto] |

## Problemas, por prioridade

### Críticos (dados errados ou perdidos)

1. **Sessão vazia vira dado.** Registrar sem preencher grava dor 0, estresse 0, sono 0 h e mostra "Bem-estar 70". Entra nos gráficos e no que vai para a evolução da cliente. [visto]
2. **Ficha se perde sem aviso** ao fechar o prontuário ou tocar fora. Sessão em preenchimento também é descartada. [visto na ficha; código na sessão]
3. **Exclusão sem confirmação nem desfazer:** cliente, atendimento, serviço, sessão (com fotos), foto e lista de avisos. [código]
4. **Atendimento ligado à cliente pelo nome.** Renomear separa o histórico; homônimas se misturam. [código]
5. **Respostas novas da cliente são ignoradas** nos campos da ficha já preenchidos, sem avisar. [código]

### Altos (atrapalham o dia a dia)

6. Não há edição de atendimento, serviço nem sessão. [código]
7. Pedido aprovado fica sem horário. [código]
8. Agenda sem duração nem conflito; a visão Dia vai só das 8h às 19h, mas o link oferece "Noite" até 21h. [código]
9. Visão Dia no celular: o cartão de detalhe cobre a linha do tempo e esconde o atendimento das 14h. [visto]
10. "Link de primeiro atendimento" não aparece no Início pelo celular. [visto]
11. "Gerar link novo" não desativa o antigo; não há como revogar um link. [código]
12. "Excluir minha conta" apaga só o perfil. [código]
13. Avisos contam todas as clientes como destinatárias, mesmo sem link ou notificação ativa. [código]

### Médios (clareza)

14. Prontuário no celular: quatro botões só com ícone (lápis, corrente, download, +); a aba "Termos" fica cortada. [visto]
15. Evolução desabilitada com "Sem telefone", sem caminho para resolver. [visto]
16. Atalhos "Novo serviço" e "Nova lista de avisos" só trocam de aba. [código]
17. Recarregar a página volta ao Início; telas não têm endereço. O botão voltar do Android deve ser testado. [código]
18. Digitar um nome não cadastrado no atendimento cria a cliente sem perguntar. [visto]
19. Mapa de dores: figura masculina para todas, alvos pequenos e um texto sobreposto no centro que parece marca d'água (vale conferir a licença da imagem). [visto]
20. Textos: "Libere em as configurações" e "Soma dos 1 atendimento". [visto]
21. "Previsto para hoje R$ 0,00" com "Serviço indeterminado" ou "Primeiro atendimento", sem explicar. [visto]

## Situação das correções (24/12/2026)

As tabelas e a lista acima descrevem o app **antes** das correções.

**Corrigidos (itens):** 1, 2, 3, 4, 5, 6, 10, 11, 14, 15, 16, 17, 18, 20 e 21. Também: recuperar senha, convite de instalar sobre as perguntas de feedback e página de evolução mais larga que a tela.

**Corrigidos em parte**
- 8: a visão Dia vai das 7h às 22h e há aviso quando dois atendimentos têm o mesmo horário. Sem duração, por decisão.
- 9: o resumo do atendimento fica acima da linha do tempo, sem cobri-la.
- 12: o botão agora se chama "Excluir dados do perfil", que é o que ele faz. Excluir a conta inteira continua não existindo.
- 13: o aviso mostra quantas clientes têm link. Não dá para saber quantas permitiram notificações.

**Não corrigidos**
- 7: aprovar pedido continua sem pedir horário, para manter a seleção como é hoje. O horário pode ser definido em "Editar".
- 19: o mapa de dores precisa de uma imagem nova. A atual tem um texto sobreposto no centro; vale conferir a licença.
- Pergunta de gestação para todas as pessoas e períodos de hoje que já passaram.

**Limites conhecidos**
- Sessões antigas salvas com zero continuam com zero; não dá para saber se foi preenchido.
- Editar um atendimento não avisa a cliente pelo WhatsApp.

## Sobre o protótipo

21 telas: início, agenda, novo atendimento, pedido, bloqueio, clientes, nova cliente, resumo, ficha, sessão, evolução, links, avisos, novo aviso, mais, serviços, quatro telas da cliente e o início no computador. Os dados são fictícios.

**Só redesenho (usa o que já existe):** "Precisa de você" no início, resumo da cliente com alertas de saúde, links com status e ação em texto, ficha por partes, salvamento automático, "Não avaliei" na sessão.

**Funcionalidade nova (precisa de decisão e desenvolvimento):** duração do serviço e horários livres; editar/remarcar/cancelar; horário na aprovação; filtros "Sem retorno" e "Aniversariantes"; modelos de aviso automáticos (retorno, véspera, aniversário); cliente acompanhar e cancelar o pedido; exportar dados e recuperar senha.

## Ordem sugerida

1. Itens 1 a 3 (pequenos e protegem os dados).
2. Editar/remarcar, horário na aprovação e ligação por identificador (itens 4, 6, 7).
3. Agenda com duração e conflito.
4. Novo início e perfil da cliente.
5. Avisos por modelo.

## Fora do escopo, mas importante

`backend/.env` está versionado no Git e contém credenciais de banco (`DB_USER`, `DB_PASS`). Se ainda valem, troque a senha e tire o arquivo do repositório. A pasta `backend` parece não ser usada pelo app atual.

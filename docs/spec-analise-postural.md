# Spec: análise postural

Status: **implementado** (fases 1, 2 e 3 em versão simples). Onde o que foi construído difere do texto abaixo, vale esta lista:

- Vistas: frente, costas, perfil direito e perfil esquerdo, à escolha.
- Imagens ficam em `posturalPhotos` (com `assessmentId` e `view`), separadas das fotos de medição.
- Comparação: duas análises lado a lado, com as medidas de antes e depois.
- Ainda não feito: apagar ficha e fotos ao excluir a cliente; detecção automática de pontos; PDF elaborado; mostrar a análise à cliente.
- Código: `posture.js` (medidas), `PosturalAnalysis.jsx` (telas), `postureStore.js`, `posturePdf.js`; testes em `posture.test.mjs`.

## 1. Objetivo

A profissional fotografa a cliente, marca pontos do corpo na foto e recebe medidas posturais. Pode fazer isso na **ficha de anamnese** (avaliação inicial ou reavaliação avulsa) e **durante uma sessão**. Tudo fica num histórico único por cliente, visível na ficha e refletido nos gráficos.

## 2. O que já existe e será aproveitado

- Fotos na sessão, com posição (Frente, Costas, Perfil esquerdo, Perfil direito) e medições manuais de linha e ângulo.
- Compressão da foto antes de salvar.
- Gráfico de ângulos ao longo do tempo.

O que falta: foto na ficha, pontos anatômicos com nome, medidas calculadas, conclusão da avaliação, histórico unificado e comparação.

## 3. Casos de uso

| # | Como | Quero | Para |
|---|---|---|---|
| U1 | profissional | fazer a análise postural na ficha | registrar o estado inicial |
| U2 | profissional | fazer a análise postural durante a sessão | reavaliar |
| U3 | profissional | rolar a ficha e ver todas as análises, inclusive as das sessões | enxergar o histórico |
| U4 | profissional | comparar duas datas lado a lado | mostrar o que mudou |
| U5 | profissional | ver a evolução das medidas em gráficos | acompanhar o tratamento |
| U6 | profissional | gerar um relatório em PDF | entregar ou arquivar |
| U7 | profissional | editar ou excluir uma análise | corrigir erros |

## 4. Fluxo (o mesmo na ficha e na sessão)

1. **Nova análise postural.** Escolher as vistas: Frente, Costas, Perfil esquerdo, Perfil direito. Basta uma.
2. **Foto** de cada vista, pela câmera ou galeria. Antes de fotografar, uma dica curta: corpo inteiro, celular na altura do quadril, a cerca de 2,5 m, pés alinhados.
3. **Alinhar** (opcional): girar a foto até uma referência vertical da parede ficar reta na grade. Sem isso, o celular torto vira "desvio" da cliente.
4. **Marcar os pontos**, um de cada vez, com o nome do ponto e um boneco indicando onde tocar. Há zoom, "desfazer" e "pular ponto".
5. **Resultado:** as medidas aparecem sobre a foto. A profissional marca os achados e escreve observações.
6. **Salvar.** Na sessão, é salva junto com a sessão. Na ficha, é salva na hora.

Sair no meio pede confirmação.

## 5. Pontos e medidas (proposta, a validar com a profissional)

| Vista | Pontos marcados | Medidas calculadas |
|---|---|---|
| Frente / Costas | orelhas, ombros, quadris (cristas), joelhos, tornozelos | inclinação da cabeça, dos ombros, da pelve e dos joelhos em relação à horizontal, com o lado mais alto; desvio do tronco em relação à linha média |
| Perfil | orelha, ombro, quadril, joelho, tornozelo | anteriorização da cabeça (orelha x ombro), inclinação do tronco (ombro x quadril), alinhamento quadril-joelho-tornozelo |

Uma medida só é calculada se os pontos dela foram marcados. Ponto pulado aparece como "—", nunca como zero.

**Achados** (marcação manual, com "outro"): cabeça anteriorizada, ombro elevado (D/E), ombros protrusos, hipercifose, hiperlordose, retificação lombar, pelve em anteversão ou retroversão, desnível pélvico (D/E), joelho valgo ou varo, joelho hiperestendido, suspeita de escoliose.

O app **não diagnostica**. As medidas vêm de uma foto em duas dimensões e servem para comparar a mesma cliente ao longo do tempo. O relatório dirá isso.

## 6. Telas

**Ficha de anamnese, nova seção "Análise postural"**
- Botão "Nova análise".
- Lista rolável, da mais recente para a mais antiga. Cada item mostra data, origem ("Ficha" ou "Sessão 3"), miniaturas e os achados.
- A mais antiga tem o selo "Inicial".
- Tocar abre o detalhe. "Comparar" permite escolher duas datas.

**Sessão (nova ou em edição)**
- Bloco "Análise postural" separado de "Fotos".
- O detalhe da sessão mostra a análise, com atalho para comparar com a anterior.

**Gráficos**
- Um gráfico por medida, com pelo menos 2 análises da mesma vista.
- Quadro "Inicial x atual" das medidas.
- Para desníveis, o valor mostra o lado (D ou E) e a melhora é a aproximação de zero.

**Relatório em PDF**
- Dados da cliente, data, fotos com as marcações, tabela de medidas, achados, observações e, se houver análise anterior, a comparação.

## 7. Dados

Nova coleção `users/{uid}/anamneses/{clientId}/posturalAssessments/{id}`:

```
date            "2026-12-24"
origin          "anamnese" | "sessao"
checkpointId    "" ou id da sessão
views           { frente: { photoId, rotation, points: {ombroD:{x,y}, ...} }, ... }
metrics         { frente: { ombros: {graus, ladoAlto}, ... } }
findings        ["cabeca_anteriorizada", ...]
observations    texto
schemaVersion   1
createdAt, updatedAt
```

As imagens ficam em documentos separados (`photoAnalyses`, com `assessmentId` e `view`), porque cada documento do Firestore tem limite de 1 MB. As regras de acesso atuais (só a dona da conta) já cobrem a nova coleção.

As fotos e medições antigas continuam como estão. Não serão convertidas em análises.

Excluir uma análise apaga as fotos dela. Excluir uma sessão apaga a análise feita nela, com aviso.

## 8. Privacidade

Foto de corpo é dado sensível (LGPD).
- Ficam só no prontuário. Não entram no link de evolução nem em material de divulgação.
- A autorização de imagem atual trata do uso das fotos. Antes da primeira análise, o app mostra a situação dela.
- Hoje, excluir uma cliente tira o acesso pela tela, mas a ficha e as fotos continuam no banco. Junto com esta entrega, a exclusão deve apagar esses dados.

## 9. Entrega em fases

| Fase | Conteúdo | Cobre |
|---|---|---|
| 1 | Modelo de dados, fluxo de foto e marcação, medidas, ficha e sessão, histórico, editar e excluir | U1, U2, U3, U7 |
| 2 | Comparação lado a lado e gráficos | U4, U5 |
| 3 | Relatório em PDF | U6 |
| Depois | Detectar os pontos automaticamente por IA, no próprio aparelho, com correção manual | |

## 10. Critérios de aceite (fase 1)

- Criar uma análise na ficha e outra numa sessão. As duas aparecem na lista da ficha, com a origem certa.
- Reabrir uma análise mostra os pontos no mesmo lugar em celular e computador.
- Ponto não marcado não gera medida.
- Uma linha desenhada com inclinação conhecida produz o ângulo esperado, com o lado correto (teste automático).
- Fechar no meio pede confirmação.
- Funciona no Android (app e navegador), iPhone (navegador) e computador.

## 11. Perguntas antes de implementar

1. Os pontos e achados da seção 5 são os que você usa? Falta ou sobra algum?
2. Quais vistas você costuma fotografar?
3. A cliente deve ver a análise no link de evolução, ou é só para a profissional?
4. O PDF precisa sair já na primeira entrega?

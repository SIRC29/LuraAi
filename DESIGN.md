---
name: LucrAI
description: A pasta do contador — fichário de demonstrativos financeiros para o dono de pequeno negócio, em tema claro e escuro.
colors:
  tinta: "#0b2e21"
  tinta-2: "#124333"
  tinta-3: "#1b5a44"
  tinta-texto: "#dcefe4"
  tinta-texto-suave: "#8fbaa4"
  tinta-realce: "#7fe0a8"
  mesa: "#e8eeea"
  folha: "#ffffff"
  folha-2: "#f4f7f5"
  folha-3: "#eaf0ec"
  regua: "#d6dfda"
  regua-2: "#c3cec8"
  regua-forte: "#0b2e21"
  texto: "#14211b"
  texto-2: "#4b5a52"
  texto-3: "#586760"
  acao: "#15803d"
  acao-escura: "#0f6a32"
  receita: "#15803d"
  receita-texto: "#136a34"
  receita-fundo: "#e4f3e9"
  receita-borda: "#bfe3cb"
  despesa: "#dc2626"
  despesa-texto: "#b1201f"
  despesa-fundo: "#fbe7e6"
  despesa-borda: "#f3c3c0"
  alerta: "#b45309"
  alerta-texto: "#8a4007"
  alerta-fundo: "#fdefdc"
  info: "#1d4ed8"
  info-texto: "#1e40af"
  info-fundo: "#e6edff"
  info-borda: "#c9d6fb"
  cat-1: "#136a34"
  cat-2: "#eda100"
  cat-3: "#2fb58a"
  cat-4: "#c0562b"
  cat-5: "#6676bd"
  cat-6: "#c2498a"
  cat-outras: "#8a968f"
  grafico-grade: "#e3e9e5"
  grafico-anterior: "#b9c6bf"
typography:
  display:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.25rem, 1.9vw, 1.75rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
    fontFeature: "tabular-nums lining-nums"
  headline:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.02rem"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.74rem"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0.06em"
rounded:
  carimbo: "4px"
  sm: "6px"
  aba: "8px"
  md: "10px"
  balao: "12px"
  flutuante: "14px"
  pilula: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "24px"
  pagina-x: "40px"
  capa-largura: "244px"
components:
  button-primary:
    backgroundColor: "{colors.acao}"
    textColor: "{colors.folha}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "9px 16px"
  button-primary-hover:
    backgroundColor: "{colors.acao-escura}"
    textColor: "{colors.folha}"
  button-secondary:
    backgroundColor: "{colors.folha}"
    textColor: "{colors.texto}"
    rounded: "{rounded.sm}"
    padding: "9px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.folha-2}"
    textColor: "{colors.texto}"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.despesa-texto}"
    rounded: "{rounded.sm}"
    padding: "9px 16px"
  button-danger-hover:
    backgroundColor: "{colors.despesa-fundo}"
    textColor: "{colors.despesa-texto}"
  button-link:
    backgroundColor: "transparent"
    textColor: "{colors.acao-escura}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
  input:
    backgroundColor: "{colors.folha}"
    textColor: "{colors.texto}"
    rounded: "{rounded.sm}"
    padding: "9px 12px"
  painel:
    backgroundColor: "{colors.folha}"
    textColor: "{colors.texto}"
    rounded: "{rounded.md}"
    padding: "22px 24px"
  aba:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.tinta-texto}"
    rounded: "{rounded.aba}"
    padding: "11px 14px 11px 12px"
  aba-hover:
    backgroundColor: "{colors.tinta-2}"
    textColor: "{colors.folha}"
  aba-active:
    backgroundColor: "{colors.mesa}"
    textColor: "{colors.tinta}"
  chip:
    backgroundColor: "{colors.folha}"
    textColor: "{colors.texto}"
    rounded: "{rounded.pilula}"
    padding: "7px 13px"
  chip-hover:
    backgroundColor: "{colors.folha-2}"
    textColor: "{colors.acao-escura}"
  badge-receita:
    backgroundColor: "{colors.receita-fundo}"
    textColor: "{colors.receita-texto}"
    typography: "{typography.label}"
    rounded: "{rounded.carimbo}"
    padding: "2px 8px 2px 7px"
  badge-despesa:
    backgroundColor: "{colors.despesa-fundo}"
    textColor: "{colors.despesa-texto}"
    typography: "{typography.label}"
    rounded: "{rounded.carimbo}"
    padding: "2px 8px 2px 7px"
  rotulo-alerta:
    backgroundColor: "{colors.alerta-fundo}"
    textColor: "{colors.alerta-texto}"
    typography: "{typography.label}"
    rounded: "{rounded.carimbo}"
    padding: "2px 8px"
  rotulo-sugestao:
    backgroundColor: "{colors.info-fundo}"
    textColor: "{colors.info-texto}"
    typography: "{typography.label}"
    rounded: "{rounded.carimbo}"
    padding: "2px 8px"
---

# Design System: LucrAI

## Overview

**Creative North Star: "A pasta do contador"**

O LucrAI é um fichário de relatórios financeiros. A coluna da esquerda é a capa do fichário, em verde-tinta profundo, com as divisórias (abas) de cada tela; a aba ativa tem a cor da mesa e se funde com a página, inclusive nos cantos côncavos. Cada tela é uma folha de demonstrativo pousada sobre uma mesa cinza-esverdeada fria: a folha é branca, tem uma régua hairline de 1px ao redor e nenhuma sombra. O primeiro conteúdo de qualquer tela é o número real do período, lido como um DRE: Receitas − Despesas = Resultado, com a Margem como régua fina e um traço duplo contábil sob o Resultado.

A densidade é a de uma ferramenta financeira de trabalho, não a de um painel de marketing: tabelas, filtros e formulários se comportam como o usuário espera, os numerais são tabulares e alinhados à direita numa única coluna, e verde/vermelho aparecem só nos valores, sinais e badges, nunca como decoração. Uma única família tipográfica (Hanken Grotesk) carrega toda a hierarquia por peso e tamanho. O sistema recusa o painel SaaS de cartões iguais com número grande e ícone, e recusa sombras como meio de separar superfícies.

O tema escuro não é uma inversão: a mesa vira madeira escura, as folhas ficam em verde-grafite e a capa sobe um degrau (#0f3a2b) para continuar lendo como objeto separado da mesa, sem mudar de matiz. Os semânticos ganham versões mais claras sobre fundos profundos em vez de pastéis, e a troca de tema cruza as cores em 220ms em vez de saltar.

**Key Characteristics:**
- Capa verde-tinta à esquerda com abas que se fundem com a mesa quando ativas; no celular as abas sobem para o alto como divisórias de pasta.
- Folhas brancas sobre mesa cinza-esverdeada; réguas de 1px no lugar de sombras.
- Numerais tabulares com algarismos alinhados (`tabular-nums lining-nums`) em todo valor monetário; totais com traço duplo contábil (`3px double`).
- Verde = receita/positivo, vermelho = despesa/negativo, âmbar = alerta, azul = sugestão; a cor sempre vem acompanhada de texto ou sinal.
- Uma família (Hanken Grotesk, pesos 400–800); rótulos em caixa alta pequena com espaçamento aberto.
- Tema claro e escuro definidos pelos mesmos tokens; os gráficos leem os tokens na hora de desenhar.

## Colors

Uma paleta de escritório: verde-tinta de capa, papel branco e cinza-esverdeado de mesa, com os semânticos financeiros como única cor saturada em tela.

### Primary
- **Verde-tinta** (`tinta`, #0b2e21): capa do fichário (navegação), cabeçalho do assistente flutuante, balão do usuário no chat e tooltip dos gráficos. É a cor da marca; no escuro sobe um degrau (#0f3a2b, com #174d3b / #1f6249) para a capa não se confundir com a mesa.
- **Tinta 2 e 3** (`tinta-2` #124333, `tinta-3` #1b5a44): hover das abas, botões da capa e seletor de período do flutuante; `tinta-3` é o fundo do avatar e, no escuro, o balão do usuário.
- **Texto sobre tinta** (`tinta-texto` #dcefe4, `tinta-texto-suave` #8fbaa4): rótulos e texto secundário dentro da capa.
- **Realce de capa** (`tinta-realce`, #7fe0a8): o "AI" da marca, o símbolo quadrado da marca, o anel de foco interno das abas e, no escuro, o fundo do botão flutuante.
- **Ação** (`acao` #15803d, `acao-escura` #0f6a32): fundo do botão primário, cursor de texto, `accent-color` e cor dos links (`--link` = `acao-escura` no claro, #4cc47a no escuro). Coincide com o verde de receita de propósito: agir é lançar e crescer.

### Secondary
- **Receita** (`receita` #15803d, `receita-texto` #136a34, `receita-fundo` #e4f3e9, `receita-borda` #bfe3cb): barras e fatias de receita nos gráficos, valores positivos, badge "Receita", mensagem de sucesso e chip "Fato". No escuro: #22a04d / #5ccf88 / #15301f / #24533a.
- **Despesa** (`despesa` #dc2626, `despesa-texto` #b1201f, `despesa-fundo` #fbe7e6, `despesa-borda` #f3c3c0): barras de despesa, valores negativos, badge "Despesa", mensagem de erro, botão de ação destrutiva no hover. No escuro: #e5484d / #f28b8b / #3a1c1c / #5a2a2a.

### Tertiary
- **Alerta âmbar** (`alerta` #b45309, `alerta-texto` #8a4007, `alerta-fundo` #fdefdc): chip "Alerta" na análise financeira e nota de exemplo no login. No escuro: #d97706 / #f5b45c / #3a2a12.
- **Informação azul** (`info` #1d4ed8, `info-texto` #1e40af, `info-fundo` #e6edff, `info-borda` #c9d6fb): chip "Sugestão" e mensagens informativas. No escuro: #60a5fa / #93b8fb / #1a2440 / #2b3a66.
- **Categorias dos gráficos** (`cat-1`…`cat-6`): verde-tinta #136a34, âmbar #eda100, menta #2fb58a, barro #c0562b, ardósia #6676bd, framboesa #c2498a; `cat-outras` #8a968f para o agrupamento a partir da sétima categoria. Validadas para daltonismo nos dois temas; no escuro: #2a8f4e, #c08f22, #2e9a76, #c96538, #7a8ad0, #c75a92, outras #6b786f. A amostra de cor na tabela de participação usa exatamente a cor da fatia.

### Neutral
- **Mesa** (`mesa`, #e8eeea; escuro #0f1713): fundo do corpo e da aba ativa.
- **Folha** (`folha` #ffffff, `folha-2` #f4f7f5, `folha-3` #eaf0ec; escuro #17211c / #1c2823 / #22302a): painéis, inputs e botão secundário; `folha-2` é hover de linha de tabela e campo desabilitado; `folha-3` é trilho de barras, fundo do controle segmentado e badge neutro.
- **Réguas** (`regua` #d6dfda, `regua-2` #c3cec8, `regua-forte` #0b2e21; escuro #2a3a32 / #37493f / #c8d8ce): `regua` para bordas de painel e linhas de tabela; `regua-2` para bordas de input, cabeçalho de tabela e menus; `regua-forte` só para o traço duplo dos totais. Hover de input: #a9b7b0 (escuro #4f6459).
- **Texto** (`texto` #14211b, `texto-2` #4b5a52, `texto-3` #586760; escuro #e7eee9 / #b4c1b9 / #8f9d95): corpo, texto de apoio e rótulos/placeholder, nessa ordem de ênfase. Todos passam de 4,5:1 sobre a folha nos dois temas.
- **Gráficos** (`grafico-texto` = `texto-2`, `grafico-grade` #e3e9e5, `grafico-anterior` #b9c6bf, `grafico-tooltip` = `tinta`; escuro #b4c1b9 / #2a3a32 / #4f6459 / #2f4038): lidos por `graficos.js` em tempo de desenho via `getComputedStyle`.

### Named Rules
**A Regra da Cor com Sinal.** Verde e vermelho aparecem apenas em valores, sinais, barras e badges de receita/despesa, sempre acompanhados de texto ou de +/−; nunca em fundos de painel, títulos ou decoração.

**A Regra da Tinta Acima da Mesa.** A capa (`tinta`) mantém o matiz verde-tinta nos dois temas e fica sempre um degrau separada da mesa: no claro a mesa é mais clara que a capa, no escuro a capa sobe para #0f3a2b. O realce (`tinta-realce`) é idêntico nos dois temas.

**A Regra dos Seis Degraus.** Os gráficos usam no máximo seis cores de categoria na ordem `cat-1`…`cat-6`; da sétima categoria em diante tudo é agrupado em "Outras" com `cat-outras`.

## Typography

**Display Font:** Hanken Grotesk (com system-ui, Segoe UI, Roboto, Helvetica Neue, Arial)
**Body Font:** Hanken Grotesk (mesma família)
**Label/Mono Font:** não há; os números usam `font-variant-numeric: tabular-nums lining-nums` na mesma família.

**Character:** Uma grotesca humanista única, carregada do Google Fonts nos pesos 400, 500, 600, 700 e 800. A hierarquia nasce de peso, tamanho e espaçamento entre letras, não de uma segunda família: títulos apertam o tracking (−0,01em a −0,02em), rótulos abrem (0,06em a 0,08em) em caixa alta.

### Hierarchy
- **Display** (600–700, `clamp(1.25rem, 1.9vw, 1.75rem)`, 1.15, −0,02em, tabular): os três valores do Demonstrativo e os operadores entre eles; o Resultado sobe para 700. A Margem usa `clamp(1.15rem, 1.5vw, 1.4rem)`. Abaixo de 860px: 1,35rem; abaixo de 480px: 1,2rem alinhado à direita.
- **Headline** (700, 1.5rem, 1.2, −0,01em): o h1 de cada tela ("Visão geral", "Movimentações"); 1,3rem abaixo de 600px. A marca "LucrAI" usa 800, 1,3rem, −0,02em.
- **Title** (600, 1.02rem, −0,01em): h2 dos painéis ("Análise financeira", "Despesas por categoria"), com 14px de margem inferior.
- **Body** (400, 15px no corpo, 1.5): texto corrente; tabelas em 0,92rem; falas do chat em 0,95rem com 1.55; texto de apoio em `texto-2`; `.texto-pequeno` em 0,85rem.
- **Label** (600–700, 0,7–0,74rem, 0,05–0,08em, caixa alta): cabeçalhos de tabela (0,74rem, 0,06em, `texto-3`), rótulos do Demonstrativo (0,74rem, 0,08em), título do menu de configurações (0,08em), chips Fato/Alerta/Sugestão (700, 0,7rem, 0,06em) e badges Receita/Despesa (700, 0,72rem, 0,05em). Rótulos de campo de formulário ficam em caixa normal (600, 0,82rem, 0,01em, `texto-2`).

### Named Rules
**A Regra do Eixo Único.** Todo valor monetário, percentual ou data numérica recebe `tabular-nums lining-nums` e se alinha à direita numa única coluna; o rótulo em caixa alta acima dele é o que define o eixo de registro.

**A Regra da Família Única.** Não há segunda família tipográfica nem fonte mono; peso e tamanho fazem toda a hierarquia.

## Layout

Casca em grade de duas colunas (`244px minmax(0, 1fr)`) com altura mínima de 100dvh: a capa à esquerda é `position: sticky` em altura total, com padding `22px 0 18px 18px` para as abas encostarem na borda direita e se fundirem com a mesa; a página à direita tem padding `28px 40px 56px` e largura máxima de 1320px. O cabeçalho da página alinha título e descrição à esquerda e os controles (seletor de período, botões) à direita pela base, com 22px abaixo.

Painéis se empilham com 18px entre si; `duas-colunas` é uma grade de duas colunas iguais com 18px de vão. Dentro do painel o padding é `22px 24px` e o cabeçalho do painel fica a 14px do conteúdo. O Demonstrativo é uma grade de seis colunas (valor, operador, valor, operador, valor, margem) com 18px de vão e padding `22px 28px 20px`; os operadores − e = têm o mesmo tamanho e deslocamento dos valores. Formulários usam `repeat(auto-fit, minmax(180px, 1fr))` com vão `14px 16px`; filtros são uma linha flexível alinhada pela base. Linhas de tabela têm `11px 10px` de padding; linhas de análise e de comparação têm 12px e 9px verticais, respectivamente, separadas por régua superior. Gráficos de um mesmo painel têm a mesma altura (280px; compacto 220px; 240px no celular).

Ritmo de espaçamento observado: 4, 6, 8, 10, 12, 14, 16, 18, 22, 24, 28, 40 px.

Breakpoints:
- **≤1200px**: tabelas lado a lado viram uma coluna (`duas-colunas-tabelas`), para as colunas numéricas caberem inteiras.
- **≤1100px**: página com padding `24px 28px 48px`; Demonstrativo com 22px laterais.
- **≤860px**: casca de uma coluna; a capa vai para o alto como barra sticky (marca + usuário em cima, abas numa linha rolável abaixo, raio `8px 8px 0 0` com cantos côncavos para baixo); o menu de configurações abre para baixo; Demonstrativo em duas colunas sem operadores; página `20px 16px 40px`; painéis `18px 16px`.
- **≤600px**: abas em coluna (ícone sobre texto, 0,72rem); formulários em uma coluna; h1 1,3rem; células `9px 6px`; chat e flutuante em altura de viewport.
- **≤480px**: o Demonstrativo vira uma coluna de DRE, uma linha por conta, rótulo à esquerda e valor à direita, régua entre linhas e traço duplo sob o Resultado.
- **Login/cadastro ≤900px**: a divisão meio a meio vira capa em cima e folha embaixo; o demonstrativo ilustrativo some.

## Elevation & Depth

Plano por regra. Superfícies em repouso não têm sombra: a folha se separa da mesa por contraste de cor e por uma régua de 1px (`regua`); linhas de tabela, análises e comparações se separam por réguas de 1px; totais levam `3px double regua-forte`. A aba ativa não "sobe", ela se funde com a mesa usando `box-shadow` sólido sem desfoque apenas para desenhar os cantos côncavos (`4px 4px 0 4px mesa`), o que é geometria, não elevação.

Sombra existe somente no que está solto da folha: o menu de configurações, o botão e a janela do assistente flutuante. Essas são as únicas superfícies flutuantes do sistema. O controle segmentado ativo usa uma sombra mínima de 1px que lê como a opção "pousando" sobre o trilho.

### Shadow Vocabulary
- **Menu flutuante** (`box-shadow: 0 18px 40px -18px rgba(11, 46, 33, 0.45)`; escuro `0 18px 40px -18px rgba(0, 0, 0, 0.75)`): menu de configurações.
- **Janela flutuante** (`box-shadow: 0 24px 56px -16px rgba(11, 46, 33, 0.45)`; escuro `0 24px 56px -16px rgba(0, 0, 0, 0.7)`): janela do assistente flutuante.
- **Botão flutuante** (`box-shadow: 0 10px 24px -6px rgba(11, 46, 33, 0.5)`; hover `0 14px 28px -8px rgba(11, 46, 33, 0.55)` com `translateY(-2px)`): botão redondo do assistente.
- **Segmento ativo** (`box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), inset 0 0 0 1px regua`): opção escolhida do controle de tema.
- **Foco** (`box-shadow: 0 0 0 3px rgba(21, 128, 61, 0.28)`; escuro `rgba(127, 224, 168, 0.35)`): anel de foco de inputs, botões e links. Na capa, o foco é um anel interno `inset 0 0 0 2px tinta-realce`.

### Named Rules
**A Regra da Régua.** Separação é sempre uma linha de 1px, nunca uma sombra; sombra só aparece no que está desprendido da folha (menu, flutuante).

**A Regra do Traço Duplo.** Todo total de um demonstrativo fecha com `3px double regua-forte`; nenhum outro elemento usa borda dupla.

## Shapes

Cantos levemente arredondados, em dois raios: 6px (`raio`) para inputs, botões, mensagens e foco; 10px (`raio-g`) para painéis, Demonstrativo, cartão de acesso, menu de configurações. Fora da escala e justificados pela forma: 4px nos chips de rótulo e badges (quase retos, como carimbos), 8px nas abas (`8px 0 0 8px` no desktop, `8px 8px 0 0` no celular) e no símbolo da marca, 12px nos balões do chat (com o canto de encontro em 4px), 14px na janela flutuante, pílula (999px) nos chips de pergunta sugerida e círculo no avatar, spinner, botão flutuante e no ponto de 6px dentro do badge.

Bordas são sempre 1px sólidas; a única exceção é o traço duplo dos totais. Ícones são SVG de traço (1,75 de espessura, pontas e junções arredondadas, 18–20px) herdando `currentColor`; a marca é um quadrado de 30px em `tinta-realce` com a letra "L" em `tinta`. Barras de progresso (margem, participação) têm 6px de altura e raio 3px sobre trilho `folha-3`.

## Components

### Buttons
Diretos e discretos: cor de ação sólida, sem sombra, texto 600.
- **Shape:** cantos de 6px (`raio`), padding `9px 16px`, linha 1.3, gap 8px para ícone; `botao-pequeno` em `5px 10px` e 0,85rem.
- **Primary:** fundo `acao` com texto branco; hover `acao-escura`; `:active` desce 1px (`translateY(1px)`, 60ms); desabilitado em 55% de opacidade.
- **Secondary:** fundo `folha`, texto `texto`, borda 1px `regua-2`; hover `folha-2` com borda `regua-hover`.
- **Danger (`botao-perigo`):** transparente com texto `despesa-texto`; só no hover/foco ganha fundo `despesa-fundo` e borda `despesa`. Na tabela, Editar e Excluir ficam separados por 12px para evitar o clique errado.
- **Link (`botao-link`):** transparente, texto `link`, padding `6px 10px`; hover `folha-3`.
- **Botões da capa (sair, engrenagem):** transparentes com texto `tinta-texto-suave`; hover `tinta-2` com texto branco; a engrenagem gira 30° em 320ms quando aberta.
- **Hover / Focus:** transições de 160ms `cubic-bezier(0.2, 0.7, 0.2, 1)`; foco por `box-shadow` (`foco`).

### Chips
- **Perguntas sugeridas (`chip`):** pílula branca com borda `regua-2`, `7px 13px`, 0,86rem, peso 500; hover `folha-2` com borda `acao` e texto `link`.
- **Badges Receita/Despesa (`badge`):** 4px de raio, `2px 8px 2px 7px`, 0,72rem 700 caixa alta 0,05em, com um ponto de 6px em `currentColor` antes do texto; `receita` em fundo/texto de receita, `despesa` em fundo/texto de despesa, `neutro` em `folha-3`/`texto-2`.
- **Rótulos Fato/Alerta/Sugestão (`insight .rotulo`):** 4px de raio, `2px 8px`, 0,7rem 700 caixa alta 0,06em; Fato em receita, Alerta em âmbar, Sugestão em azul, padrão `folha-3`/`texto-2`. Ocupam uma coluna fixa de 86px à esquerda do texto da análise.

### Cards / Containers
- **Corner Style:** 10px (`raio-g`).
- **Background:** `folha`.
- **Shadow Strategy:** nenhuma (ver Elevation & Depth).
- **Border:** 1px `regua`.
- **Internal Padding:** `22px 24px` (`18px 16px` abaixo de 860px); Demonstrativo `22px 28px 20px`; cartão de acesso `36px 36px 30px`.
- **Mensagens (`mensagem`):** faixa de 6px de raio, `10px 14px`, 0,92rem, com fundo/texto/borda da cor semântica (erro = despesa, sucesso = receita, info = azul).
- **Estado vazio:** centralizado, `30px 16px`, `texto-2` com o título em `texto` e negrito.

### Inputs / Fields
- **Style:** fundo `folha`, borda 1px `regua-2`, raio 6px, padding `9px 12px`, fonte herdada; placeholder em `texto-3`; cursor em `acao`; selects sem aparência nativa com chevron SVG de 16px à direita (cor `texto-2`); inputs numéricos em tabular.
- **Label:** acima do campo, 600, 0,82rem, `texto-2`, 6px de distância.
- **Hover:** borda `regua-hover`.
- **Focus:** borda `acao` + anel `foco`.
- **Disabled:** fundo `folha-2`, texto `texto-3`, cursor proibido.
- **Senha:** botão mostrar/ocultar de 32px dentro do campo, transparente, ícone 19px.

### Navigation
A capa do fichário. Fundo `tinta`, marca em 800 no topo (26px abaixo), lista de abas com 2px de vão, rodapé com usuário (avatar circular 32px em `tinta-3`), engrenagem e Sair separados por régua `rgba(255,255,255,0.12)`.
- **Aba:** ícone de traço 20px + texto 500, `tinta-texto`, padding `11px 14px 11px 12px`, raio `8px 0 0 8px`.
- **Hover:** fundo `tinta-2`, texto branco.
- **Ativa:** fundo `mesa`, texto `tinta` (no escuro `texto`), peso 600, cantos côncavos de 10px acima e abaixo desenhados com `box-shadow` sólido na cor da mesa, de modo que a aba se funde com a página.
- **Foco:** anel interno 2px `tinta-realce`.
- **Mobile (≤860px):** barra sticky no alto, abas em linha rolável sem scrollbar, raio `8px 8px 0 0` e cantos côncavos para baixo; ≤600px ícone sobre texto em 0,72rem.

### Demonstrativo (componente assinatura)
A primeira linha de todo dashboard, lida como um DRE: três colunas Receitas − Despesas = Resultado e, à direita, a Margem separada por régua vertical. Cada conta tem rótulo em caixa alta (`texto-3`), valor em display tabular (receita em `receita-texto`, despesa em `despesa-texto`, resultado em `texto` com 700 e colorido conforme positivo/negativo) e legenda em `texto-2`. Sob cada valor há uma régua de 1px; sob o Resultado, o traço duplo `3px double regua-forte`. A Margem traz uma barra de 6px (`regua-margem`) que cresce de 0 a 100% em 420ms, verde ou vermelha conforme o sinal. Abaixo de 480px vira uma coluna de contas com rótulo à esquerda e valor à direita. O mesmo padrão aparece em miniatura no painel ilustrativo do login (`auth-exemplo`).

### Tabelas
Cabeçalho em label caixa alta `texto-3` com régua `regua-2`; linhas com régua `regua`, a última sem régua; hover de linha em `folha-2`; colunas numéricas (`numero`) à direita, sem quebra, tabulares; coluna de ações à direita com 12px entre botões; o wrapper rola horizontalmente com 8px de sangria.

### Controle segmentado (tema)
Trilho `folha-3` com 8px de raio e 4px de padding, três opções em grade; cada opção tem ícone 18px sobre texto 0,78rem 500 `texto-2`, raio 6px; a ativa sobe em `folha` com 600 e sombra mínima; o foco do input invisível vira o anel `foco` no segmento. A preferência (claro/escuro/sistema) fica em `localStorage` (`lucrai_tema`), é aplicada como `data-tema` no `<html>` e anunciada pelo evento `lucrai:tema`; a troca cruza as cores em 220ms pela classe `tema-mudando`.

### Chat e assistente flutuante
A conversa corre direto na folha, separada do formulário por uma régua. Balões de 12px de raio, `12px 16px`, largura máxima 78%: usuário em `bolha-usuario` (= `tinta`; escuro `tinta-3`) com texto branco e canto de encontro de 4px; assistente em `folha` com borda `regua`; erro em cores de despesa com botão "repetir" contornado. Indicador de digitação com três pontos de 7px pulsando em 1s. O flutuante é um botão circular de 54px (`tinta` com ícone branco; no escuro `tinta-realce` com ícone `tinta`) no canto inferior direito e uma janela de 400px com raio 14px, cabeçalho em `tinta` e corpo em `folha`.

## Do's and Don'ts

### Do:
- **Do** separar superfícies e linhas com réguas de 1px (`regua`, `regua-2`) e reservar sombra para menu e flutuante (A Regra da Régua).
- **Do** fechar todo total com `3px double regua-forte` e deixar os valores acima com régua simples de 1px.
- **Do** aplicar `tabular-nums lining-nums` e alinhamento à direita em todo número de valor, percentual ou variação, com o rótulo em caixa alta definindo o eixo.
- **Do** usar verde/vermelho apenas em valores, sinais, barras e badges, sempre com texto ou +/− acompanhando; âmbar para alerta e azul para sugestão.
- **Do** definir toda cor por token de `:root` e redefini-la em `:root[data-tema='escuro']`; gráficos leem os tokens com `getComputedStyle` e redesenham no evento `lucrai:tema`.
- **Do** manter os ícones como SVG de traço 1,75 em `currentColor`, 18–20px, com pontas arredondadas.
- **Do** animar estados com 160ms `cubic-bezier(0.2, 0.7, 0.2, 1)` e respeitar `prefers-reduced-motion` zerando durações.
- **Do** dar a gráficos do mesmo painel a mesma altura e a mesma ordem de cores `cat-1`…`cat-6`, agrupando o excedente em "Outras".

### Don't:
- **Don't** usar sombra para elevar painéis, cartões, inputs ou linhas de tabela em repouso.
- **Don't** montar o dashboard como grade de cartões iguais com número grande e ícone; o Demonstrativo é uma faixa única Receitas − Despesas = Resultado.
- **Don't** introduzir uma segunda família tipográfica, fonte mono ou pesos fora de 400–800 de Hanken Grotesk.
- **Don't** usar verde ou vermelho como fundo de painel, título ou destaque decorativo, nem cor como único sinal de receita/despesa.
- **Don't** trocar a cor da capa (`tinta`) ou do realce (`tinta-realce`) entre temas.
- **Don't** usar mais de seis cores de categoria em um gráfico, nem cores fora de `cat-1`…`cat-6`/`cat-outras`.
- **Don't** colocar Editar e Excluir encostados: a ação destrutiva fica transparente até o hover/foco e separada por 12px.

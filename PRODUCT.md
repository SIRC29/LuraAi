# Product

<!-- impeccable:product-schema 1 -->

> Registro inferido do código, da documentação em `docs/` e do pedido do dono do
> projeto ("melhorar o visual com base em gestão financeira de empresa"), sem
> entrevista. Itens marcados **[inferido]** precisam de confirmação.

## Platform

web

## Users

- **Dono de pequeno negócio** (padaria, loja, prestador de serviço) que faz o
  próprio controle financeiro, sem contador no dia a dia. Usa no computador no
  fim do expediente e no celular entre tarefas. **[inferido]** da documentação
  ("pequenos negócios", seed "Padaria Demonstração") e das telas responsivas.
- Trabalha em português do Brasil, com valores em R$.

## Product Purpose

O LucrAI mostra para onde o dinheiro do negócio está indo: receitas e despesas
por categoria, resultado (lucro/prejuízo), margem, evolução mensal e comparação
com o período anterior. Gera uma análise automática em frases (fato, alerta,
sugestão) e oferece um assistente de IA que responde perguntas usando somente
os dados cadastrados. Sucesso é o dono enxergar a situação real em segundos e
saber o que revisar.

## Positioning

Assistente de IA preso aos números reais do usuário: nunca inventa valores,
sempre diz o período analisado, separa fatos de estimativas e de sugestões, e
não executa lançamentos. O dashboard e a IA usam as mesmas fórmulas no servidor
(uma única fonte de verdade).

## Operating Context

- Fluxo: cadastrar categorias → lançar movimentações → ler o dashboard →
  perguntar à IA. Período padrão do assistente: últimos 3 meses.
- Sem contador, sem integração bancária ou importação de extratos; tudo é
  digitado manualmente.
- Rodando na Vercel (frontend estático + API serverless) ou localmente pelo
  próprio backend.

## Capabilities and Constraints

- Telas: Login, Cadastro, Dashboard, Movimentações, Categorias, Assistente IA,
  mais um assistente flutuante em todas as telas internas.
- Frontend em HTML, CSS e JavaScript puro, sem build; Chart.js via cdnjs
  (única origem externa de script permitida pela CSP do backend).
- Terminologia fixa: Receita, Despesa, Resultado, Margem de lucro,
  Movimentações, Categorias, Período, Análise financeira, Assistente.
- Regras financeiras ficam no backend; o frontend só exibe.
- Sem exportação, anexos, recorrência, múltiplas empresas ou perfis
  (limitações documentadas).

## Brand Commitments

- Nome **LucrAI** (grafia "Lucr" + "AI" em destaque).
- Verde = dinheiro/receita/positivo; vermelho = despesa/negativo; âmbar =
  alerta. Esta semântica de cor é usada em todas as telas e nos gráficos e deve
  ser preservada.
- Voz: consultor direto e simples falando com o dono do negócio; sem jargão,
  sem promessas de resultado.

## Evidence on Hand

- Dados de demonstração fictícios em `database/seed.sql` (usuário
  "Padaria Demonstração", 3 meses de lançamentos). Não há depoimentos,
  clientes, preços ou métricas de mercado — nada disso pode ser inventado nas
  telas.

## Product Principles

1. O número real na frente de tudo: a situação do período é a primeira coisa
   que se lê em qualquer tela.
2. Fato, alerta e sugestão nunca se confundem.
3. Familiaridade de ferramenta financeira: tabelas, filtros e formulários se
   comportam como o usuário espera; a marca vive nos detalhes.
4. Funciona igual no celular e no computador; nada depende de hover.
5. A IA é um consultor com limites claros, não um oráculo.

## Accessibility & Inclusion

Contraste mínimo 4,5:1 em texto; foco visível por teclado; cor nunca é o único
sinal (receita/despesa sempre acompanhadas de texto ou sinal +/−).

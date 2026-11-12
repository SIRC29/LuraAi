# Documentação geral — LucrAI

## Objetivo

O LucrAI ajuda pequenos negócios a entender a própria situação financeira:
onde o dinheiro está indo, quais categorias pesam mais, se há lucro ou
prejuízo, como o resultado evolui e o que pode melhorar. Além do controle
tradicional (categorias e movimentações), oferece análise automática e um
assistente de IA que responde perguntas com base nos dados reais cadastrados.

## Arquitetura

```
Navegador (HTML/CSS/JS + Chart.js)
   │  Fetch + JSON + Bearer JWT
   ▼
API REST (Node.js/Express)  ──SQL parametrizado──▶  PostgreSQL (Supabase)
   │
   └── contexto financeiro em texto ──▶ API de IA (Chat Completions) ──▶ resposta
```

- O navegador nunca fala com o banco nem com a IA; só com a API.
- A IA nunca acessa o banco; recebe um contexto montado pelo backend com os
  dados do usuário autenticado.
- Credenciais (banco, JWT, IA) ficam só em `backend/.env`.

Detalhes por camada: [FRONTEND.md](FRONTEND.md), [BACKEND.md](BACKEND.md),
[BANCO_DE_DADOS.md](BANCO_DE_DADOS.md), [INTELIGENCIA_ARTIFICIAL.md](INTELIGENCIA_ARTIFICIAL.md).

## Funcionalidades implementadas

| Área | O que existe |
|---|---|
| Autenticação | cadastro (nome, e-mail único, senha ≥ 8), login, logout, `/auth/me`, JWT com expiração, páginas internas protegidas, 16 categorias padrão no cadastro |
| Categorias | listar (com quantidade de movimentações), criar, editar, excluir; nome único por tipo; não exclui nem muda tipo de categoria em uso; isoladas por usuário |
| Movimentações | criar, listar, consultar, editar, excluir; filtros por tipo, categoria e período; validação completa (valor > 0, data real, categoria do mesmo usuário e tipo) |
| Dashboard | receitas, despesas, resultado, margem; despesas e receitas por categoria com %; evolução mensal; comparação com o período anterior (variações, categorias em alta); movimentações recentes; filtros: este mês, 30 dias, 3 meses, este ano, todo o histórico, personalizado |
| Análise financeira | frases geradas no backend (fato / alerta / sugestão): situação, maior categoria, concentração, comprometimento das receitas, comparação, gastos em alta, sugestão de revisão |
| Assistente IA | chat com histórico da sessão, período analisado, perguntas sugeridas, carregamento, erros amigáveis com "Tentar novamente"; backend monta o contexto, repete tentativas e usa modelos reserva quando o provedor falha |
| Segurança | bcrypt, JWT, validação no servidor, isolamento por usuário, SQL parametrizado, CORS, rate limit, helmet/CSP, RLS no Supabase |
| Testes | 86 testes automatizados (unitários, API com banco simulado, integração com banco real) + coleção Postman + roteiro manual |

## Regras financeiras

| Regra | Fórmula | Caso especial |
|---|---|---|
| Resultado | receitas − despesas | > 0 lucro · < 0 prejuízo · = 0 equilíbrio · sem movimentações: sem dados |
| Margem de lucro | resultado ÷ receitas × 100 | receitas = 0 → "não disponível" (`null`), nunca divide por zero |
| Percentual por categoria | total da categoria ÷ total do tipo × 100 | sem despesas → não calcula (`null`) |
| Variação vs. período anterior | (atual − anterior) ÷ anterior × 100 | anterior = 0 → `null` |
| Período anterior | mesmo número de dias, terminando na véspera do início | sem período definido → sem comparação |
| Categorias em alta | despesa da categoria cresceu em relação ao período anterior | só quando há histórico anterior |

Todos os cálculos filtram por usuário autenticado e pelo período pedido.
Dados de períodos diferentes nunca se misturam: o período anterior é
consultado separadamente.

## Fluxos principais

1. **Cadastro → uso**: cadastro cria usuário + categorias → login devolve token
   → o frontend guarda o token no localStorage e o envia em cada requisição.
2. **Lançar movimentação**: escolhe tipo → categorias daquele tipo → valida →
   `POST /movimentacoes` → lista e dashboard refletem na hora.
3. **Analisar**: dashboard com período → `GET /dashboard` devolve indicadores,
   gráficos e insights prontos; o frontend só desenha.
4. **Perguntar à IA**: pergunta + período → backend monta contexto com os
   mesmos números do dashboard → IA responde → chat mostra resposta e período.

## Limitações conhecidas (não implementado)

- Sem recuperação de senha por e-mail, sem confirmação de e-mail.
- Sem múltiplas empresas por usuário, sem perfis/permissões.
- Sem exportação (CSV/PDF), anexos ou lançamentos recorrentes.
- Histórico do chat é apenas da sessão do navegador; a IA recebe só as últimas 6 falas como contexto.
- O seed de demonstração usa dados fictícios; não há importação de extratos.

## Estrutura de pastas

Veja o [README.md](../README.md) na raiz.

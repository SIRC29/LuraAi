# Assistente de Inteligência Artificial

## Fluxo

```
Navegador ─(pergunta + período)─▶ POST /api/assistente/perguntar
   backend: dashboardService.obter(usuário, período)      ← mesmos números do dashboard
            movimentacaoService.listar(até 40 lançamentos)
            montarContextoFinanceiro() → texto em português
            iaClient.conversar([system, user]) ─▶ API de IA (Chat Completions)
   ◀─ { resposta, fonte, modelo, periodo, resumo }
```

A IA **nunca acessa o banco**: recebe apenas o texto montado pelo backend com
os dados do usuário autenticado. A chave fica só no servidor (`AI_API_KEY`).

## O que vai no contexto

Montado em `backend/src/services/assistenteService.js` → `montarContextoFinanceiro`:

- período analisado e quantidade de movimentações;
- total de receitas, total de despesas, resultado e situação (lucro/prejuízo/equilíbrio);
- margem de lucro (ou "não disponível" sem receitas);
- despesas por categoria com valor, percentual e quantidade de lançamentos;
- receitas por categoria;
- evolução mensal (receitas | despesas | resultado);
- comparação com o período anterior (valores, variação %) e categorias de despesa em alta;
- últimas 40 movimentações (data, tipo, categoria, descrição, valor);
- a tela em que o usuário está (quando a pergunta vem do assistente flutuante presente em todas as telas internas).

Tudo em texto corrido, não em JSON, para o modelo ler com facilidade e para a
equipe conseguir explicar na apresentação. O período padrão na tela é
"Últimos 3 meses"; o usuário pode trocar.

## Prompt do sistema (resumo das regras)

1. Usar somente os números do bloco de dados; nunca inventar valores.
2. Dizer sempre de qual período os números vêm.
3. Diferenciar FATOS, ESTIMATIVAS (contas feitas a partir dos dados, declaradas como tal) e SUGESTÕES.
4. Não prometer que uma economia garante determinado lucro.
5. Avisar quando os dados não bastam e dizer o que falta cadastrar.
6. Não executar nem simular lançamentos; só analisar e orientar.
7. Linguagem simples, parágrafos curtos, valores em R$ e percentuais com uma casa.

O texto completo está em `PROMPT_SISTEMA` no mesmo arquivo. Temperatura 0,2
para respostas estáveis.

## Comportamentos especiais

| Situação | Comportamento |
|---|---|
| Usuário sem movimentações no período | Backend responde sem chamar a IA (`fonte: "sistema"`), orientando a cadastrar dados. Economiza cota e evita invenção. |
| `AI_API_KEY`/`AI_MODEL` vazios | `503 Assistente indisponível: a API de IA não está configurada...` — o resto do sistema funciona. |
| Chave recusada (401/403 do provedor) | `503 ... chave da API de IA foi recusada pelo provedor.` |
| Limite do provedor (429) | `503 O serviço de IA atingiu o limite de uso...` |
| Provedor com erro 5xx / resposta vazia | `502 O serviço de IA não respondeu corretamente...` |
| Timeout (`AI_TIMEOUT_MS`, padrão 30 s) ou rede | `503 A IA demorou demais... / Não foi possível conectar...` |
| Mais de 10 perguntas por minuto | `429` pelo rate limit |

O frontend mostra qualquer uma dessas mensagens num balão de erro no chat e
libera o campo para tentar de novo.

## Provedores

Qualquer API compatível com `POST {AI_BASE_URL}/chat/completions` (formato
OpenAI). Configuração no `.env`:

| Provedor | AI_BASE_URL | AI_MODEL (exemplo) |
|---|---|---|
| Google Gemini (gratuito) | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-3.6-flash` |
| Groq (gratuito) | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |

Confira o nome do modelo na documentação do provedor escolhido; nomes mudam
com o tempo.

## Como validar as respostas

1. Abra o dashboard no mesmo período usado no chat e compare os números citados.
2. Pergunte "Qual é minha maior despesa?" — a categoria e o valor devem ser os
   primeiros da tabela "Onde o dinheiro está indo".
3. Pergunte sobre um período sem dados — a resposta deve dizer que não há dados.
4. Troque a chave por uma inválida e confirme a mensagem amigável.

O teste automatizado `backend/tests/api/assistente.test.js` cobre estes
cenários com um provedor simulado, inclusive conferindo que o contexto
enviado contém os totais corretos.

## Limites conhecidos

- Não há memória entre perguntas: cada pergunta vai com o contexto completo
  (o histórico do chat é só visual, na sessão do navegador).
- A qualidade da resposta depende do modelo escolhido; modelos pequenos podem
  arredondar números — por isso o resumo numérico (`resumo`) volta junto na
  resposta e o dashboard é a fonte oficial.

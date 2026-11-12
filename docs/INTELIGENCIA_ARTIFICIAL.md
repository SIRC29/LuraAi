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

## Resiliência: por que a IA "parava do nada" e o que foi feito

Os provedores gratuitos falham de forma intermitente: limite de pedidos por
minuto (429), limite **diário** (o plano gratuito do Gemini permite poucas
dezenas de pedidos por dia em alguns modelos), sobrecarga (503), resposta
vazia e lentidão (modelos "pensantes" podem levar mais de 30 s raciocinando).
Antes, qualquer uma dessas falhas virava erro na tela na primeira tentativa.

Agora `iaClient.conversar`:

1. tenta o modelo principal até `AI_MAX_TENTATIVAS` vezes (padrão 3), com
   espera crescente (0,8 s → 1,6 s → 3,2 s) e respeitando `Retry-After`;
2. se ele continuar falhando por limite, sobrecarga, resposta vazia, timeout
   ou modelo inexistente, passa aos modelos reserva de `AI_MODEL_FALLBACK`
   (mesmo provedor, mesma chave), em ordem;
3. tudo dentro de `AI_BUDGET_MS` (padrão 55 s), para nunca estourar o limite
   da função na Vercel (60 s);
4. no Gemini pede `reasoning_effort: low` automaticamente (resposta em
   segundos em vez de dezenas de segundos). Se o provedor recusar o parâmetro,
   repete sem ele. Controle com `AI_REASONING_EFFORT` (`low`, `medium`,
   `high`, `off`);
5. não limita tokens por padrão (`AI_MAX_TOKENS=0`): em modelos pensantes o
   raciocínio consome o limite e a resposta chegava cortada.

Cota diária esgotada não é repetida (não adianta esperar segundos): a mensagem
explica isso e o backend passa direto ao modelo reserva. Cada tentativa fica
registrada no log do servidor (`IA [modelo] tentativa 2/3 falhou (limite 429)`).

No navegador, o balão de erro traz o botão **Tentar novamente**, que reenvia a
mesma pergunta sem precisar digitá-la de novo.

## Comportamentos especiais

| Situação | Comportamento |
|---|---|
| Usuário sem movimentações no período | Backend responde sem chamar a IA (`fonte: "sistema"`), orientando a cadastrar dados. Economiza cota e evita invenção. |
| `AI_API_KEY`/`AI_MODEL` vazios | `503 Assistente indisponível: a API de IA não está configurada...` — o resto do sistema funciona. |
| Chave recusada (401/403 do provedor) | `503 ... chave da API de IA foi recusada pelo provedor.` (sem novas tentativas) |
| Modelo inexistente (404) | `503 ... o modelo de IA configurado não foi encontrado no provedor` (tenta os reservas) |
| Limite do provedor (429) | repete com espera; persistindo, modelo reserva; por fim `503 O serviço de IA está no limite de uso...` |
| Cota diária gratuita esgotada | modelo reserva; sem reserva, `503 O limite diário gratuito do provedor de IA foi atingido...` |
| Provedor com erro 5xx / resposta vazia | repete e troca de modelo; por fim `502 O serviço de IA não respondeu corretamente...` |
| Timeout (`AI_TIMEOUT_MS`, padrão 40 s) ou rede | repete e troca de modelo; por fim `503 A IA demorou demais... / Não foi possível conectar...` |
| Mais de 10 perguntas por minuto | `429` pelo rate limit |

O frontend mostra qualquer uma dessas mensagens num balão de erro no chat, com
o botão "Tentar novamente", e libera o campo.

## Continuação da conversa

O navegador envia junto com a pergunta as últimas 6 falas (`historico`:
`[{ papel: 'usuario' | 'assistente', texto }]`), que entram como mensagens
anteriores da conversa. Assim "e como reduzo isso?" faz sentido para a IA. Os
números válidos continuam sendo só os do bloco de dados da mensagem atual
(regra 10 do prompt). Falas de erro não são enviadas.

## Provedores

Qualquer API compatível com `POST {AI_BASE_URL}/chat/completions` (formato
OpenAI). Configuração no `.env`:

| Provedor | AI_BASE_URL | AI_MODEL (exemplo) |
|---|---|---|
| Google Gemini (gratuito) | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-3.6-flash` |
| Groq (gratuito) | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |

Confira o nome do modelo na documentação do provedor escolhido; nomes mudam
com o tempo. Para listar os modelos que a sua chave enxerga:

```bash
curl -H "Authorization: Bearer SUA_CHAVE" https://generativelanguage.googleapis.com/v1beta/openai/models
```

Recomendado no plano gratuito do Gemini: modelo principal + reservas "lite",
que têm cota diária maior, por exemplo
`AI_MODEL_FALLBACK=gemini-3.5-flash-lite,gemini-2.5-flash-lite,gemini-2.5-flash`.
Na Vercel, cadastre as mesmas variáveis em *Settings → Environment Variables*.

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

- A memória da conversa é curta (últimas 6 falas da sessão do navegador) e
  cada pergunta vai com o contexto financeiro completo.
- A qualidade da resposta depende do modelo escolhido; modelos pequenos podem
  arredondar números — por isso o resumo numérico (`resumo`) volta junto na
  resposta e o dashboard é a fonte oficial.

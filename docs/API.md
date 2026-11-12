# API REST do LucrAI

Base local: `http://localhost:3000/api`

## Padrão das respostas

Sucesso:
```json
{ "success": true, "data": { }, "message": "Operação realizada com sucesso" }
```

Erro (com `detalhes` opcional quando há mais de um problema de validação):
```json
{ "success": false, "error": { "message": "Descrição do erro", "detalhes": ["..."] } }
```

| Status | Quando |
|---|---|
| 200 / 201 | sucesso / criado |
| 400 | dados inválidos, JSON malformado, período inválido |
| 401 | sem token, token inválido/expirado, login incorreto |
| 403 | origem não autorizada pelo CORS |
| 404 | rota ou registro não encontrado (inclui registro de outro usuário) |
| 409 | e-mail já cadastrado, categoria repetida ou em uso |
| 422 | categoria inexistente/de outro usuário/de outro tipo na movimentação |
| 429 | limite de requisições (login/cadastro: 30 por 15 min; assistente: 10 por min) |
| 502 / 503 | provedor de IA respondeu com erro / IA ou banco indisponível |
| 500 | erro interno (nunca expõe detalhes em produção) |

## Autenticação

Rotas privadas exigem o cabeçalho `Authorization: Bearer <token>`. O token é
devolvido pelo login e expira em `JWT_EXPIRES_IN` (padrão 8 h).

### POST /auth/register
```json
{ "nome": "Maria Padaria", "email": "maria@exemplo.com", "senha": "Senha@123" }
```
Regras: nome 2–120, e-mail válido (guardado em minúsculas), senha 8–72.
Cria também as 16 categorias padrão.

Resposta `201`:
```json
{ "success": true, "data": { "usuario": { "id": "uuid", "nome": "Maria Padaria", "email": "maria@exemplo.com", "criado_em": "2026-11-04T13:00:00.000Z" } }, "message": "Cadastro realizado com sucesso." }
```
E-mail repetido → `409 Este e-mail já está cadastrado.`

### POST /auth/login
```json
{ "email": "maria@exemplo.com", "senha": "Senha@123" }
```
Resposta `200`:
```json
{ "success": true, "data": { "token": "eyJ...", "usuario": { "id": "uuid", "nome": "Maria Padaria", "email": "maria@exemplo.com" } }, "message": "Login realizado com sucesso." }
```
Errado → `401 E-mail ou senha incorretos.` (mesma mensagem para e-mail inexistente).

### GET /auth/me
Resposta `200`: `{ "data": { "usuario": { "id", "nome", "email" } } }`

## Categorias

### GET /categorias?tipo=despesa
`tipo` é opcional (`receita` | `despesa`).
```json
{ "success": true, "data": [ { "id": "uuid", "nome": "Energia", "tipo": "despesa", "criado_em": "...", "quantidade_movimentacoes": 2 } ] }
```

### POST /categorias
```json
{ "nome": "Embalagens", "tipo": "despesa" }
```
`201` com a categoria. Nome repetido (ignora maiúsculas) no mesmo tipo → `409`.

### PUT /categorias/:id
Mesmo corpo. Trocar o tipo de uma categoria com movimentações → `409`.

### DELETE /categorias/:id
`200` ou `409 Esta categoria possui N movimentação(ões)...`.

## Movimentações

### GET /movimentacoes
Filtros opcionais (query string): `tipo`, `categoria_id`, `inicio`, `fim` (datas `AAAA-MM-DD`).
```json
{ "success": true, "data": [ { "id": "uuid", "categoria_id": "uuid", "categoria": "Energia", "tipo": "despesa", "descricao": "Conta de luz", "valor": 890, "data": "2026-10-12", "criado_em": "...", "atualizado_em": "..." } ] }
```
Valores vêm como número; datas como texto `AAAA-MM-DD`.

### POST /movimentacoes
```json
{ "tipo": "despesa", "categoria_id": "uuid", "descricao": "Conta de luz", "valor": 890.5, "data": "2026-10-12" }
```
Regras: tipo válido; `categoria_id` UUID de categoria do usuário **e do mesmo tipo** (senão `422`);
descrição 1–240; valor > 0 (senão `400`); data real no formato `AAAA-MM-DD`.
Resposta `201` com a movimentação completa.

### GET /movimentacoes/:id · PUT /movimentacoes/:id · DELETE /movimentacoes/:id
Registro de outro usuário ou inexistente → `404`.

## Dashboard

### GET /dashboard?inicio=2026-10-01&fim=2026-10-31
Sem `inicio`/`fim` considera todo o histórico (e não há comparação).

```json
{
  "success": true,
  "data": {
    "periodo": { "inicio": "2026-10-01", "fim": "2026-10-31", "descricao": "de 01/10/2026 a 31/10/2026" },
    "totais": { "receitas": 16339.2, "despesas": 14012, "resultado": 2327.2, "margem": 14.24, "situacao": "lucro", "quantidadeMovimentacoes": 17 },
    "despesasPorCategoria": [ { "id": "uuid", "nome": "Funcionários", "total": 4800, "quantidade": 1, "percentual": 34.26 } ],
    "receitasPorCategoria": [ { "id": "uuid", "nome": "Vendas", "total": 15391.6, "quantidade": 4, "percentual": 94.2 } ],
    "historicoMensal": [ { "mes": "2026-10", "receitas": 16339.2, "despesas": 14012, "resultado": 2327.2 } ],
    "comparacao": {
      "periodoAnterior": { "inicio": "2026-08-31", "fim": "2026-09-30" },
      "anterior": { "receitas": 14918.4, "despesas": 13660, "resultado": 1258.4, "margem": 8.44, "situacao": "lucro", "quantidadeMovimentacoes": 17 },
      "variacao": { "receitas": 9.52, "despesas": 2.58 }
    },
    "categoriasEmAlta": [ { "id": "uuid", "nome": "Fornecedores", "totalAtual": 3872, "totalAnterior": 3520, "variacaoPercentual": 10 } ],
    "insights": [ { "tipo": "fato", "texto": "Lucro de R$ 2.327,20 no período..." }, { "tipo": "alerta", "texto": "..." }, { "tipo": "sugestao", "texto": "..." } ],
    "recentes": [ { "id": "uuid", "tipo": "receita", "descricao": "Vendas da semana 4", "valor": 3772, "data": "2026-10-27", "categoria": "Vendas" } ]
  }
}
```

`situacao`: `lucro` | `prejuizo` | `equilibrio` | `sem_dados`. `margem` é `null`
sem receitas; `percentual` é `null` sem total; `comparacao` é `null` sem período.

## Assistente

### POST /assistente/perguntar
```json
{ "pergunta": "Qual é minha maior despesa?", "inicio": "2026-08-07", "fim": "2026-11-04", "tela": "Movimentações" }
```
`inicio`/`fim` opcionais (mesma regra do dashboard). Pergunta 2–1500 caracteres.
`tela` opcional (até 40 caracteres): nome da tela em que o usuário está, enviado pelo assistente flutuante para a IA considerar o contexto.
`historico` opcional: últimas falas da conversa, `[{ "papel": "usuario" | "assistente", "texto": "..." }]` (no máximo 6 são usadas, cada uma até 1500 caracteres), para perguntas de continuação.

Resposta `200`:
```json
{ "success": true, "data": { "resposta": "Sua maior despesa no período é Fornecedores...", "fonte": "ia", "modelo": "gemini-3.6-flash", "periodo": { "inicio": "...", "fim": "...", "descricao": "..." }, "resumo": { "receitas": 31257.6, "despesas": 31392, "resultado": -134.4, "margem": -0.43, "situacao": "prejuizo", "quantidadeMovimentacoes": 35 } } }
```
Sem movimentações no período a resposta vem com `fonte: "sistema"` (texto fixo,
sem chamar a IA). O backend repete tentativas e usa os modelos reserva antes de
devolver erro: IA não configurada → `503`; provedor com erro → `502`;
chave recusada, modelo inexistente, limite do provedor, timeout ou rede →
`503`, sempre com mensagem amigável. `modelo` informa qual modelo respondeu.

## Utilidade

### GET /health
`{ "success": true, "data": { "status": "ok", "horario": "..." } }`

## Exemplo com curl

```bash
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"demo@lucrai.com.br\",\"senha\":\"Demo@12345\"}"
```
```bash
curl "http://localhost:3000/api/dashboard?inicio=2026-10-01&fim=2026-10-31" -H "Authorization: Bearer SEU_TOKEN"
```

Coleção pronta para Postman/Thunder Client: [LucrAI.postman_collection.json](LucrAI.postman_collection.json).

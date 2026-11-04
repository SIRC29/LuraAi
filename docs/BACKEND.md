# Backend (Node.js + Express)

## Organização

```
backend/src/
├── server.js                 valida o .env, testa o banco, abre a porta
├── app.js                    monta o Express: helmet, CORS, JSON, rotas, estáticos, 404, erros
├── config/
│   ├── env.js                único lugar que lê process.env
│   ├── db.js                 Pool do pg, query(), transacao(), parsers de NUMERIC/DATE
│   └── categoriasPadrao.js   16 categorias criadas no cadastro
├── routes/
│   ├── index.js              /health, /auth (público) e rotas privadas com `autenticar`
│   ├── authRoutes.js         register, login, me
│   ├── categoriaRoutes.js    CRUD
│   ├── movimentacaoRoutes.js CRUD
│   ├── dashboardRoutes.js    GET /
│   └── assistenteRoutes.js   POST /perguntar
├── controllers/              validam a entrada (utils/validacao), chamam o service, respondem (utils/http)
├── services/
│   ├── authService.js        bcrypt + JWT; cadastro numa transação com as categorias padrão
│   ├── categoriaService.js   regras: nome único por tipo, não excluir/mudar tipo em uso
│   ├── movimentacaoService.js regras: categoria do mesmo usuário e tipo
│   ├── dashboardService.js   consultas agregadas + fórmulas de utils/financeiro
│   ├── assistenteService.js  monta o contexto em texto e chama a IA
│   └── iaClient.js           HTTP para a API de IA (timeout, erros amigáveis)
├── middlewares/
│   ├── auth.js               lê o Bearer, valida o JWT, carrega req.usuario
│   ├── errorHandler.js       converte ErroApp, erros do pg e do body-parser em JSON
│   └── rateLimit.js          limites para auth e assistente (desligados em teste)
└── utils/
    ├── http.js               sucesso()/falha() no formato padrão
    ├── erros.js              classe ErroApp(mensagem, status)
    ├── validacao.js          validações de cadastro, login, categoria, movimentação, período, pergunta
    ├── periodo.js            período anterior, dias entre datas, descrição
    └── financeiro.js         resultado, margem, percentuais, variação, categorias em alta, insights
```

## Fluxo de uma requisição

```
POST /api/movimentacoes
  → helmet / cors / express.json
  → routes/index.js: autenticar (JWT → req.usuario)
  → movimentacaoController.criar: validarMovimentacao(req.body) → 400 se inválido
  → movimentacaoService.criar: confere categoria (mesmo usuário + tipo) → INSERT → SELECT
  → sucesso(res, movimentacao, 'Movimentação registrada.', 201)
  (qualquer throw cai no errorHandler)
```

## Regras financeiras (utils/financeiro.js)

Todas as fórmulas vivem num único arquivo de funções puras, testado
unitariamente, para que dashboard, análise e assistente mostrem sempre o
mesmo número:

- `resultado = receitas - despesas` → `lucro` (>0), `prejuizo` (<0), `equilibrio` (=0), `sem_dados` (sem movimentações)
- `margem = resultado / receitas × 100`; `null` quando receitas = 0 (nunca divide por zero)
- `percentual = total da categoria / total do tipo × 100`; `null` sem total
- `variação = (atual - anterior) / anterior × 100`; `null` sem anterior
- `categoriasEmAlta`: só quando existe período anterior com dados
- `gerarInsights`: frases tipadas (`fato`, `alerta`, `sugestao`) montadas a partir dos números acima; nada é estimado

## Períodos

`inicio`/`fim` chegam como `AAAA-MM-DD`; o SQL compara `data >= inicio AND data <= fim`.
O período anterior tem a mesma quantidade de dias e termina na véspera do
`inicio` (outubro inteiro → 31/08 a 30/09). Sem período, o dashboard usa todo
o histórico e não há comparação.

As datas são lidas do banco como texto (parser de `DATE` em `db.js`) para o
fuso horário do servidor nunca deslocar um dia. Valores `NUMERIC` viram
número JavaScript.

## Segurança

| Medida | Onde |
|---|---|
| Hash de senha bcrypt (custo 12) | authService |
| JWT assinado com `JWT_SECRET`, expiração configurável | authService, middlewares/auth |
| Validação de tudo que chega (tipos, tamanhos, datas reais, UUIDs) | utils/validacao, controllers |
| Isolamento por usuário: todo SQL filtra `usuario_id = $n` | services |
| Consultas sempre parametrizadas | config/db + services |
| Categoria só do próprio usuário e do mesmo tipo (service + chave composta no banco) | movimentacaoService, schema.sql |
| Erros nunca vazam SQL/stack; mensagens genéricas em produção | errorHandler |
| CORS restrito a `FRONTEND_ORIGIN` + origem própria | app.js |
| Rate limit: 30/15 min em login e cadastro, 10/min no assistente | middlewares/rateLimit |
| Cabeçalhos de segurança + CSP (scripts só próprios e cdnjs) | helmet em app.js |
| Chaves de banco e IA só no `.env` do servidor | config/env |
| Corpo JSON limitado a 50 kB | app.js |

## Serverless (Vercel)

`api/index.js` na raiz exporta o mesmo `app`; a Vercel chama a função para
`/api/*` e serve `frontend/` como estático. Com `VERCEL=1` o app liga
`trust proxy`, não serve estáticos e usa pool de 2 conexões
(`DB_POOL_MAX`). Passo a passo em INSTALACAO.md, seção 7.

## Scripts npm

| Comando | Faz |
|---|---|
| `npm run dev` | nodemon (reinicia ao salvar) |
| `npm start` | execução normal |
| `npm test` | testes unitários + API com banco simulado (sem rede) |
| `npm run test:integracao` | fluxo completo no banco do `.env` |

## Dependências

| Pacote | Uso |
|---|---|
| express 4 | servidor HTTP e rotas |
| pg 8 | driver PostgreSQL (pool de conexões) |
| bcrypt 6 | hash de senhas (binários prontos, sem compilar) |
| jsonwebtoken 9 | geração/validação do JWT |
| dotenv 16 | leitura do `.env` |
| helmet 8 | cabeçalhos de segurança |
| cors 2 | política de origens |
| express-rate-limit 7 | limitação de requisições |
| jest 29 + supertest 7 (dev) | testes |
| nodemon 3 (dev) | recarga automática |

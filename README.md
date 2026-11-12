# LucrAI — Assistente Inteligente para Gestão Financeira

Sistema de gestão financeira para pequenos negócios: cadastro de receitas e
despesas por categoria, dashboard com indicadores calculados no servidor,
análise financeira automática (texto + gráficos) e um assistente de IA que
responde perguntas usando **somente os dados reais cadastrados**.

| Camada | Tecnologia |
|---|---|
| Frontend | HTML5, CSS3, JavaScript puro, Chart.js (CDN), Fetch API |
| Backend | Node.js 18+, Express 4, JWT, bcrypt, dotenv, helmet, cors, express-rate-limit |
| Banco | PostgreSQL hospedado no **Supabase** (ou PostgreSQL local), acessado só pelo backend |
| IA | Qualquer API no padrão Chat Completions (OpenAI, Gemini, Groq...), chamada só pelo backend |
| Testes | Jest + Supertest (86 testes automatizados) · Postman/Thunder Client · navegador |

## Começando em 5 passos

1. **Banco (Supabase)**: crie um projeto, abra o *SQL Editor* e execute
   [`database/schema.sql`](database/schema.sql). Opcional: execute
   [`database/seed.sql`](database/seed.sql) para ter um usuário de demonstração
   (`demo@lucrai.com.br` / `Demo@12345`) com 3 meses de dados fictícios.
2. **Configuração**: copie `backend/.env.example` para `backend/.env` e preencha
   `DATABASE_URL` (connection string do *Session pooler* do Supabase) e
   `JWT_SECRET`. A IA é opcional (`AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL`).
3. **Instalação**:
   ```bash
   cd backend
   npm install
   ```
4. **Execução**:
   ```bash
   npm run dev
   ```
   O backend sobe em `http://localhost:3000` e já serve o frontend:
   abra **http://localhost:3000/login.html**.
5. **Testes**: `npm test` (sem banco) e `npm run test:integracao` (com o banco do `.env`).

Guia detalhado, com as telas do Supabase e os erros mais comuns:
[docs/INSTALACAO.md](docs/INSTALACAO.md). Deploy na Vercel: seção 7 do mesmo guia
(`vercel.json`, `api/index.js` e `package.json` da raiz já estão prontos).

## Estrutura do projeto

```
LucrAI/
├── api/index.js       entrada serverless (Vercel) — exporta o app Express
├── vercel.json        frontend estático + /api/* para a função
├── package.json       workspace raiz (instala o backend)
├── frontend/          HTML, CSS e JS puro (6 telas)
│   ├── css/           style.css, login.css, dashboard.css, componentes.css
│   └── js/            config, api, ui, auth, graficos, dashboard, movimentacoes, categorias, assistente
├── backend/
│   ├── src/
│   │   ├── config/        env.js (variáveis), db.js (PostgreSQL), categoriasPadrao.js
│   │   ├── routes/        mapa das rotas /api
│   │   ├── controllers/   validam entrada e formatam resposta
│   │   ├── services/      regras de negócio, SQL, IA
│   │   ├── middlewares/   auth (JWT), errorHandler, rateLimit
│   │   ├── utils/         http, erros, validacao, periodo, financeiro (fórmulas)
│   │   ├── app.js         montagem do Express
│   │   └── server.js      ponto de entrada
│   ├── tests/             unitarios/, api/ (banco simulado), integracao/ (banco real)
│   └── .env.example
├── database/          schema.sql, seed.sql, consultas_teste.sql
└── docs/              documentação completa (índice abaixo)
```

## Documentação

| Documento | Conteúdo |
|---|---|
| [DOCUMENTACAO_GERAL.md](docs/DOCUMENTACAO_GERAL.md) | Visão geral, arquitetura, regras financeiras, funcionalidades e limitações |
| [INSTALACAO.md](docs/INSTALACAO.md) | Instalação, configuração do Supabase e da IA, execução, problemas comuns |
| [API.md](docs/API.md) | Todos os endpoints com exemplos de requisição e resposta |
| [BACKEND.md](docs/BACKEND.md) | Organização do código, fluxo de uma requisição, segurança |
| [FRONTEND.md](docs/FRONTEND.md) | Telas, arquivos JS/CSS, fluxo de autenticação, como servir |
| [BANCO_DE_DADOS.md](docs/BANCO_DE_DADOS.md) | Tabelas, relacionamentos, restrições, índices, RLS no Supabase |
| [INTELIGENCIA_ARTIFICIAL.md](docs/INTELIGENCIA_ARTIFICIAL.md) | Como o assistente monta o contexto, prompt, provedores, falhas |
| [GUIA_TESTES.md](docs/GUIA_TESTES.md) | Testes automatizados, Postman/Thunder Client e roteiro manual |
| [DIVISAO_EQUIPE.md](docs/DIVISAO_EQUIPE.md) | Tarefas por integrante e cronograma |
| [LucrAI.postman_collection.json](docs/LucrAI.postman_collection.json) | Coleção pronta para Postman/Thunder Client |

## Segurança (resumo)

Senhas com bcrypt (custo 12) · JWT com expiração · validação de todos os
dados no backend · isolamento por usuário em todas as consultas · SQL sempre
parametrizado · CORS restrito · rate limit em login/cadastro/assistente ·
cabeçalhos do helmet · chaves de IA e banco só no servidor · RLS ligado no
Supabase para fechar a API REST automática.

## Licença e uso

Projeto acadêmico desenvolvido pela equipe LucrAI (8 integrantes). Os dados
do seed são fictícios e servem apenas para demonstração.

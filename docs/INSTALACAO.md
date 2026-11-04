# Manual de instalação e execução

## 1. Pré-requisitos

| Item | Versão | Onde obter |
|---|---|---|
| Node.js | 18 ou superior (testado no 24) | https://nodejs.org |
| npm | vem com o Node | — |
| Conta no Supabase | gratuita | https://supabase.com |
| Chave de API de IA | opcional | OpenAI, Google AI Studio (Gemini), Groq... |
| Git | qualquer | https://git-scm.com |

Nenhuma instalação de PostgreSQL local é necessária quando se usa o Supabase.

## 2. Banco de dados no Supabase

1. Entre em https://supabase.com → **New project**. Escolha nome, região
   (`South America (São Paulo)` é a mais próxima) e **anote a senha do banco**
   (*Database Password*): ela entra na connection string.
2. Com o projeto criado, abra **SQL Editor** (menu lateral) → **New query**.
3. Cole o conteúdo inteiro de [`database/schema.sql`](../database/schema.sql) e
   clique em **Run**. Deve aparecer `Success. No rows returned`.
   O script pode ser executado mais de uma vez sem problemas.
4. (Opcional, recomendado para a apresentação) Repita com
   [`database/seed.sql`](../database/seed.sql). Ele cria o usuário
   `demo@lucrai.com.br` (senha `Demo@12345`) com categorias e 3 meses de
   movimentações fictícias.
5. Confira em **Table Editor**: devem existir `usuarios`, `categorias` e
   `movimentacoes`, todas com o cadeado de **RLS enabled** (isso fecha a API
   REST automática do Supabase; o LucrAI só acessa o banco pelo backend).

### Connection string (DATABASE_URL)

1. No topo do painel clique em **Connect**.
2. Escolha a aba **Session pooler** (NÃO a *Direct connection*).
3. Copie a URI, que tem este formato:
   ```
   postgresql://postgres.abcdefghijklmnop:[YOUR-PASSWORD]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres
   ```
4. Troque `[YOUR-PASSWORD]` pela senha do banco. Se a senha tiver caracteres
   especiais (`@`, `#`, `/`...), codifique-os (ex.: `@` vira `%40`).

Por que o *Session pooler*: a conexão direta (`db.<ref>.supabase.co`) só
funciona por IPv6. Na maioria das redes domésticas e de faculdade o erro é
`ENETUNREACH` ou `ETIMEDOUT`. O pooler na porta 5432 funciona por IPv4.

## 3. Configurar o backend

```bash
cd backend
npm install
```

Copie o modelo de configuração:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env
# Linux/macOS
cp .env.example .env
```

Edite `backend/.env`:

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | sim | Connection string do Supabase (Session pooler) |
| `JWT_SECRET` | sim | Segredo aleatório com 32+ caracteres (gere com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `PORT` | não | Porta da API (padrão 3000) |
| `JWT_EXPIRES_IN` | não | Validade do token (padrão `8h`) |
| `DB_SSL` | não | Vazio = automático (liga para supabase.com). `true`/`false` força |
| `FRONTEND_ORIGIN` | não | Origens extras liberadas no CORS, separadas por vírgula (padrão: Live Server 5500) |
| `SERVIR_FRONTEND` | não | `true` (padrão) faz o backend servir a pasta `frontend/` |
| `AI_API_KEY` | não | Chave do provedor de IA. Vazia = assistente desligado (resto funciona) |
| `AI_BASE_URL` | não | Endpoint no padrão OpenAI (padrão `https://api.openai.com/v1`) |
| `AI_MODEL` | não | Nome do modelo (ex.: `gpt-4o-mini`, `gemini-2.5-flash`, `llama-3.3-70b-versatile`) |
| `AI_TIMEOUT_MS` | não | Tempo máximo da chamada à IA (padrão 30000) |

### Provedores de IA testados pela compatibilidade de API

| Provedor | AI_BASE_URL | Exemplo de AI_MODEL | Custo |
|---|---|---|---|
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-2.5-flash` | plano gratuito em https://aistudio.google.com/apikey |
| Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` | plano gratuito |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` | pago |

Qualquer serviço que implemente `POST {AI_BASE_URL}/chat/completions` com
`Authorization: Bearer` funciona.

## 4. Executar

```bash
cd backend
npm run dev
```

Saída esperada:

```
Banco de dados conectado (horário do servidor: ...)
LucrAI API no ar em http://localhost:3000/api
Frontend disponível em http://localhost:3000/login.html
Assistente de IA: configurado (gemini-2.5-flash)   # ou "NÃO configurado"
```

Abra **http://localhost:3000/login.html** no navegador. Crie uma conta ou
entre com o usuário de demonstração (se executou o seed).

`npm run dev` usa o nodemon (reinicia ao salvar arquivos). Em produção use
`npm start`.

### Alternativa: frontend em outro servidor

Se preferir abrir o frontend pelo **Live Server** do VS Code (porta 5500) ou
por `npx http-server frontend -p 8080`, o `js/config.js` detecta essas portas
e aponta para `http://localhost:3000/api`. Inclua a origem em
`FRONTEND_ORIGIN` se usar outra porta.

## 5. Testar

```bash
cd backend
npm test                 # 71 testes: regras financeiras, validação, API com banco simulado
npm run test:integracao  # 9 testes: fluxo completo contra o banco do .env (cria e apaga usuários de teste)
```

Roteiro de testes manuais e coleção do Postman: [GUIA_TESTES.md](GUIA_TESTES.md).

## 6. Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| `Variáveis de ambiente obrigatórias não configuradas` | `.env` não existe ou está incompleto | Copie `.env.example` para `.env` e preencha |
| `Não foi possível conectar ao banco` + `ENETUNREACH`/`ETIMEDOUT` | Connection string *Direct* (IPv6) | Use a aba **Session pooler** |
| `password authentication failed` | Senha errada ou com caractere especial sem codificar | Redefina em *Project Settings → Database → Reset password* |
| `self signed certificate` | SSL sem `rejectUnauthorized:false` | Deixe `DB_SSL` vazio ou `true` (o backend já trata) |
| `A porta 3000 já está em uso` | Outra instância rodando | Feche-a ou mude `PORT`. Windows: `Get-NetTCPConnection -LocalPort 3000` e `Stop-Process -Id <pid>` |
| Página mostra `Não foi possível conectar à API` | Backend parado ou porta diferente | Suba o backend; confira `js/config.js` |
| `Origem não autorizada pelo CORS` | Frontend servido numa origem não listada | Adicione a origem em `FRONTEND_ORIGIN` |
| Assistente devolve `não está configurada` | `AI_API_KEY`/`AI_MODEL` vazios | Preencha no `.env` e reinicie |
| Assistente devolve `chave recusada` | Chave inválida/expirada ou `AI_BASE_URL` errado para o provedor | Gere nova chave; confira a tabela de provedores |
| `npm install` falha no bcrypt | Node muito antigo | Atualize para Node 18+ (o bcrypt 6 traz binários prontos) |

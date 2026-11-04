# LucrAI — Assistente Inteligente para Gestão Financeira

MVP com frontend HTML/CSS/JavaScript puro, API Node.js/Express, PostgreSQL e assistente de IA opcional.

## Requisitos
- Node.js 18+
- PostgreSQL 14+ ou projeto Supabase PostgreSQL
- Chave de API de modelo compatível com OpenAI (opcional para usar o restante do sistema)

## Instalação
1. Crie um banco PostgreSQL e execute `database/schema.sql`.
2. (Opcional) Execute `database/seed.sql` para criar categorias padrão por usuário? O seed usa um usuário existente; veja comentários no arquivo.
3. Entre em `backend`, copie `.env.example` para `.env` e preencha as variáveis.
4. Execute `npm install` e `npm run dev`.
5. Sirva a pasta `frontend` com um servidor estático, por exemplo:
   `npx http-server ../frontend -p 5500`
6. Acesse `http://localhost:5500/cadastro.html`.

## Configuração
- `DATABASE_URL`: string de conexão PostgreSQL. No Supabase, use a connection string do projeto.
- `JWT_SECRET`: segredo longo e aleatório.
- `AI_API_KEY`: chave opcional do provedor.
- `AI_BASE_URL`: endpoint compatível com a API Chat Completions.
- `AI_MODEL`: modelo habilitado no provedor.
- `FRONTEND_ORIGIN`: origem do frontend para CORS.

O backend nunca envia credenciais ao navegador. Não publique `.env`.

## Escopo entregue
- Cadastro, login, logout e rota `/me`.
- CRUD de categorias e movimentações.
- Dashboard com filtros de período e indicadores calculados no backend.
- Análises por categoria.
- Chat de IA com contexto financeiro do usuário autenticado.
- Interface responsiva e gráficos.
- SQL, documentação e testes automatizados básicos.

A integração real com PostgreSQL e o provedor de IA depende de preencher as credenciais locais. Não há dados financeiros fictícios pré-carregados.

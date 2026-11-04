# API LucrAI

Base local: `http://localhost:3000/api`. Respostas usam `{ success, data, message }` ou `{ success:false, error:{message} }`.

Autenticação: envie `Authorization: Bearer <token>` em todas as rotas, exceto register/login.

| Método | Rota | Descrição |
|---|---|---|
| POST | `/auth/register` | Cadastro: `{nome,email,senha}` |
| POST | `/auth/login` | Login: `{email,senha}` |
| GET | `/auth/me` | Usuário autenticado |
| GET/POST | `/categorias` | Listar/criar |
| PUT/DELETE | `/categorias/:id` | Editar/excluir |
| GET/POST | `/movimentacoes` | Listar/criar |
| GET/PUT/DELETE | `/movimentacoes/:id` | Consultar/editar/excluir |
| GET | `/dashboard?inicio=YYYY-MM-DD&fim=YYYY-MM-DD` | Indicadores |
| POST | `/assistente/perguntar` | `{pergunta}` |
| GET | `/health` | Verificação da API |

Filtros da listagem: `tipo`, `categoria_id`, `inicio`, `fim`. Valores monetários são retornados como número no JSON.

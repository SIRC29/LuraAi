# Banco de dados (PostgreSQL / Supabase)

Arquivos em [`database/`](../database):

| Arquivo | Uso |
|---|---|
| `schema.sql` | cria extensão, tabelas, restrições, índices, trigger e liga o RLS. Idempotente. |
| `seed.sql` | usuário de demonstração + 3 meses de dados fictícios. Opcional. |
| `consultas_teste.sql` | consultas para conferir estrutura, totais, percentuais, isolamento e integridade |

## Modelo

```
usuarios 1 ──── N categorias
   │                 │
   └──── N movimentacoes N ────┘  (categoria_id, usuario_id, tipo) → categorias(id, usuario_id, tipo)
```

### usuarios
| Coluna | Tipo | Regras |
|---|---|---|
| id | UUID | PK, `gen_random_uuid()` |
| nome | VARCHAR(120) | NOT NULL |
| email | VARCHAR(255) | NOT NULL, UNIQUE, minúsculo, formato básico (CHECK) |
| senha_hash | TEXT | hash bcrypt, nunca a senha |
| criado_em | TIMESTAMPTZ | padrão `NOW()` |

### categorias
| Coluna | Tipo | Regras |
|---|---|---|
| id | UUID | PK |
| usuario_id | UUID | FK → usuarios, `ON DELETE CASCADE` |
| nome | VARCHAR(80) | NOT NULL, não vazio |
| tipo | VARCHAR(10) | `receita` ou `despesa` (CHECK) |
| criado_em | TIMESTAMPTZ | |
| | | UNIQUE (usuario_id, nome, tipo) — sem nome repetido no mesmo tipo |
| | | UNIQUE (id, usuario_id, tipo) — alvo da FK composta de movimentacoes |

### movimentacoes
| Coluna | Tipo | Regras |
|---|---|---|
| id | UUID | PK |
| usuario_id | UUID | FK → usuarios, CASCADE |
| categoria_id | UUID | parte da FK composta |
| tipo | VARCHAR(10) | `receita`/`despesa` |
| descricao | VARCHAR(240) | não vazia |
| valor | NUMERIC(14,2) | `CHECK (valor > 0)` |
| data | DATE | data da movimentação (sem hora) |
| criado_em / atualizado_em | TIMESTAMPTZ | `atualizado_em` mantido por trigger |
| | | FK (categoria_id, usuario_id, tipo) → categorias (id, usuario_id, tipo), `ON DELETE RESTRICT` |

A **chave estrangeira composta** é a regra mais importante do modelo: o banco
só aceita uma movimentação se a categoria existir, for do mesmo usuário e do
mesmo tipo. Isso impede, no nível mais baixo, usar categoria alheia ou lançar
uma receita numa categoria de despesa — mesmo que o backend tenha um bug.
`ON DELETE RESTRICT` impede apagar categoria em uso.

### Índices
- `idx_categorias_usuario (usuario_id, tipo)`
- `idx_movimentacoes_usuario_data (usuario_id, data DESC)` — dashboard e listagens por período
- `idx_movimentacoes_usuario_tipo (usuario_id, tipo)`
- `idx_movimentacoes_categoria (categoria_id)` — contagem por categoria e verificação da FK

## Supabase: RLS e acesso

O Supabase expõe automaticamente toda tabela do schema `public` numa API REST
(PostgREST) acessível com a chave `anon` do projeto. O LucrAI não usa essa API:
somente o backend acessa o banco, pela connection string (usuário `postgres`,
que ignora RLS). O `schema.sql` liga o **Row Level Security** nas três
tabelas sem criar políticas e retira os privilégios dos papéis `anon` e
`authenticated`: assim a API REST do Supabase não devolve nada, mesmo que
alguém descubra a URL e a chave pública do projeto.

Connection string recomendada: **Session pooler** (porta 5432, usuário
`postgres.<ref>`), que funciona em redes IPv4. Detalhes em
[INSTALACAO.md](INSTALACAO.md).

## Consultas úteis

Veja `database/consultas_teste.sql`. As principais:

```sql
-- Totais do mês atual (mesma regra do backend)
SELECT COALESCE(SUM(valor) FILTER (WHERE tipo='receita'),0) AS receitas,
       COALESCE(SUM(valor) FILTER (WHERE tipo='despesa'),0) AS despesas
FROM movimentacoes
WHERE usuario_id = (SELECT id FROM usuarios WHERE email='demo@lucrai.com.br')
  AND data >= DATE_TRUNC('month', CURRENT_DATE) AND data <= CURRENT_DATE;
```

```sql
-- Isolamento: deve retornar 0 linhas
SELECT m.id FROM movimentacoes m JOIN categorias c ON c.id = m.categoria_id
WHERE m.usuario_id <> c.usuario_id OR m.tipo <> c.tipo;
```

## Dados iniciais

As categorias padrão (5 de receita, 11 de despesa) são criadas pelo backend no
cadastro (`backend/src/config/categoriasPadrao.js`), dentro da mesma transação
do usuário. O `seed.sql` só é necessário para a demonstração.

## Backup

No Supabase: *Project Settings → Database → Backups* (plano gratuito guarda
backups diários por 7 dias). Para exportar manualmente:
`pg_dump "$DATABASE_URL" --no-owner -f lucrai.sql`.

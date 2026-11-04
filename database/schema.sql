-- =============================================================================
-- LucrAI — Estrutura do banco de dados (PostgreSQL / Supabase)
-- -----------------------------------------------------------------------------
-- Como aplicar no Supabase:
--   1. Painel do projeto → SQL Editor → New query.
--   2. Cole este arquivo inteiro e clique em Run.
--   3. O script é idempotente: pode ser executado mais de uma vez sem erro.
--
-- Tabelas: usuarios, categorias, movimentacoes (somente as necessárias ao MVP).
-- Identificadores em UUID, valores financeiros em NUMERIC(14,2), datas em DATE.
-- =============================================================================

-- gen_random_uuid() precisa da extensão pgcrypto (já vem instalada no Supabase).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- usuarios: quem acessa o sistema. A senha nunca é guardada em texto puro,
-- apenas o hash gerado pelo bcrypt no backend.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome       VARCHAR(120) NOT NULL,
  email      VARCHAR(255) NOT NULL,
  senha_hash TEXT         NOT NULL,
  criado_em  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT usuarios_email_unico UNIQUE (email),
  CONSTRAINT usuarios_email_formato CHECK (email = LOWER(email) AND email LIKE '%_@_%.__%')
);

-- -----------------------------------------------------------------------------
-- categorias: cada usuário tem as suas. O tipo (receita/despesa) define em qual
-- lado da balança a categoria entra.
-- A UNIQUE (id, usuario_id, tipo) existe para a chave estrangeira composta de
-- movimentacoes: ela garante que uma movimentação só aponte para uma categoria
-- do MESMO usuário e do MESMO tipo (regra de negócio travada no banco).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID        NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  nome       VARCHAR(80) NOT NULL,
  tipo       VARCHAR(10) NOT NULL,
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT categorias_tipo_valido CHECK (tipo IN ('receita', 'despesa')),
  CONSTRAINT categorias_nome_nao_vazio CHECK (LENGTH(TRIM(nome)) > 0),
  CONSTRAINT categorias_nome_unico_por_usuario UNIQUE (usuario_id, nome, tipo),
  CONSTRAINT categorias_id_usuario_tipo UNIQUE (id, usuario_id, tipo)
);

-- -----------------------------------------------------------------------------
-- movimentacoes: receitas e despesas lançadas pelo usuário.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movimentacoes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id    UUID          NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  categoria_id  UUID          NOT NULL,
  tipo          VARCHAR(10)   NOT NULL,
  descricao     VARCHAR(240)  NOT NULL,
  valor         NUMERIC(14,2) NOT NULL,
  data          DATE          NOT NULL,
  criado_em     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT movimentacoes_tipo_valido CHECK (tipo IN ('receita', 'despesa')),
  CONSTRAINT movimentacoes_valor_positivo CHECK (valor > 0),
  CONSTRAINT movimentacoes_descricao_nao_vazia CHECK (LENGTH(TRIM(descricao)) > 0),
  -- Chave composta: a categoria precisa existir, ser do mesmo usuário e do mesmo tipo.
  -- ON DELETE RESTRICT: não deixa excluir categoria que ainda tem movimentações.
  CONSTRAINT movimentacoes_categoria_fk
    FOREIGN KEY (categoria_id, usuario_id, tipo)
    REFERENCES categorias (id, usuario_id, tipo)
    ON DELETE RESTRICT
);

-- -----------------------------------------------------------------------------
-- Índices: as consultas do sistema sempre filtram por usuário e, em geral,
-- por data (dashboard) ou por tipo/categoria (listagens).
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_categorias_usuario         ON categorias (usuario_id, tipo);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_usuario_data ON movimentacoes (usuario_id, data DESC);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_usuario_tipo ON movimentacoes (usuario_id, tipo);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_categoria    ON movimentacoes (categoria_id);

-- -----------------------------------------------------------------------------
-- atualizado_em: mantido automaticamente por trigger a cada UPDATE.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION atualizar_atualizado_em()
RETURNS TRIGGER AS $fn$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$fn$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_movimentacoes_atualizado_em ON movimentacoes;
CREATE TRIGGER trg_movimentacoes_atualizado_em
  BEFORE UPDATE ON movimentacoes
  FOR EACH ROW EXECUTE FUNCTION atualizar_atualizado_em();

-- -----------------------------------------------------------------------------
-- SEGURANÇA NO SUPABASE (importante!)
-- O Supabase expõe toda tabela do schema public numa API REST automática
-- (PostgREST) acessível com a chave "anon" do projeto. O LucrAI NÃO usa essa
-- API: somente o backend fala com o banco, pela connection string (usuário
-- postgres, que ignora RLS). Ligar o RLS sem criar políticas fecha a API REST
-- para as chaves anon/authenticated, evitando que alguém leia os dados por fora.
-- -----------------------------------------------------------------------------
ALTER TABLE usuarios      ENABLE ROW LEVEL SECURITY;
ALTER TABLE categorias    ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimentacoes ENABLE ROW LEVEL SECURITY;

-- Cinto e suspensório: retira dos papéis públicos do Supabase qualquer
-- privilégio direto. Num PostgreSQL comum esses papéis não existem, por isso
-- o bloco confere antes (o script continua válido fora do Supabase).
DO $seguranca$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON usuarios, categorias, movimentacoes FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON usuarios, categorias, movimentacoes FROM authenticated;
  END IF;
END $seguranca$;

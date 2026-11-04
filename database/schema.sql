CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categorias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome VARCHAR(80) NOT NULL,
  tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('receita','despesa')),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(usuario_id,nome,tipo),
  UNIQUE(id,usuario_id,tipo)
);

CREATE TABLE IF NOT EXISTS movimentacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  categoria_id UUID NOT NULL,
  tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('receita','despesa')),
  descricao VARCHAR(240) NOT NULL,
  valor NUMERIC(14,2) NOT NULL CHECK (valor > 0),
  data DATE NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_categoria_usuario_tipo
    FOREIGN KEY (categoria_id,usuario_id,tipo)
    REFERENCES categorias(id,usuario_id,tipo)
    ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_mov_usuario_data ON movimentacoes(usuario_id,data DESC);
CREATE INDEX IF NOT EXISTS idx_mov_usuario_tipo ON movimentacoes(usuario_id,tipo);
CREATE INDEX IF NOT EXISTS idx_categoria_usuario ON categorias(usuario_id,tipo);

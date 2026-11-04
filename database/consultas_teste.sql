-- =============================================================================
-- LucrAI — Consultas para testar o banco (SQL Editor do Supabase)
-- -----------------------------------------------------------------------------
-- Troque 'demo@lucrai.com.br' pelo e-mail do usuário que quer conferir.
-- Os números daqui devem bater com os do dashboard da aplicação.
-- =============================================================================

-- 1) Estrutura: as 3 tabelas existem e o RLS está ligado?
SELECT c.relname AS tabela, c.relrowsecurity AS rls_ligado
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname IN ('usuarios', 'categorias', 'movimentacoes');

-- 2) Usuários cadastrados (nunca mostra o hash da senha).
SELECT id, nome, email, criado_em FROM usuarios ORDER BY criado_em;

-- 3) Categorias de um usuário com quantidade e total de movimentações.
SELECT c.nome, c.tipo, COUNT(m.id) AS quantidade, COALESCE(SUM(m.valor), 0) AS total
FROM categorias c
LEFT JOIN movimentacoes m ON m.categoria_id = c.id
WHERE c.usuario_id = (SELECT id FROM usuarios WHERE email = 'demo@lucrai.com.br')
GROUP BY c.id, c.nome, c.tipo
ORDER BY c.tipo, total DESC;

-- 4) Totais do mês atual: receitas, despesas, resultado e margem (mesma regra do backend).
WITH t AS (
  SELECT
    COALESCE(SUM(valor) FILTER (WHERE tipo = 'receita'), 0) AS receitas,
    COALESCE(SUM(valor) FILTER (WHERE tipo = 'despesa'), 0) AS despesas
  FROM movimentacoes
  WHERE usuario_id = (SELECT id FROM usuarios WHERE email = 'demo@lucrai.com.br')
    AND data >= DATE_TRUNC('month', CURRENT_DATE)
    AND data <= CURRENT_DATE
)
SELECT receitas, despesas, receitas - despesas AS resultado,
       CASE WHEN receitas > 0 THEN ROUND((receitas - despesas) / receitas * 100, 2) END AS margem_percentual
FROM t;

-- 5) Participação de cada categoria nas despesas do mês atual.
WITH d AS (
  SELECT c.nome, SUM(m.valor) AS total
  FROM movimentacoes m JOIN categorias c ON c.id = m.categoria_id
  WHERE m.usuario_id = (SELECT id FROM usuarios WHERE email = 'demo@lucrai.com.br')
    AND m.tipo = 'despesa'
    AND m.data >= DATE_TRUNC('month', CURRENT_DATE) AND m.data <= CURRENT_DATE
  GROUP BY c.nome
)
SELECT nome, total, ROUND(total / SUM(total) OVER () * 100, 2) AS percentual
FROM d ORDER BY total DESC;

-- 6) Evolução mensal de receitas e despesas.
SELECT TO_CHAR(DATE_TRUNC('month', data), 'YYYY-MM') AS mes,
       COALESCE(SUM(valor) FILTER (WHERE tipo = 'receita'), 0) AS receitas,
       COALESCE(SUM(valor) FILTER (WHERE tipo = 'despesa'), 0) AS despesas
FROM movimentacoes
WHERE usuario_id = (SELECT id FROM usuarios WHERE email = 'demo@lucrai.com.br')
GROUP BY 1 ORDER BY 1;

-- 7) Isolamento: nenhuma movimentação pode apontar para categoria de outro usuário
--    (deve retornar 0 linhas — a chave estrangeira composta garante isso).
SELECT m.id FROM movimentacoes m JOIN categorias c ON c.id = m.categoria_id
WHERE m.usuario_id <> c.usuario_id OR m.tipo <> c.tipo;

-- 8) Testes de integridade (cada um deve FALHAR com erro — isso é o esperado).
--    Descomente um por vez para executar.
-- 8a) valor zero
-- INSERT INTO movimentacoes (usuario_id, categoria_id, tipo, descricao, valor, data)
-- SELECT usuario_id, id, tipo, 'teste', 0, CURRENT_DATE FROM categorias LIMIT 1;
-- 8b) categoria de tipo diferente da movimentação (receita apontando para categoria de despesa)
-- INSERT INTO movimentacoes (usuario_id, categoria_id, tipo, descricao, valor, data)
-- SELECT usuario_id, id, 'receita', 'teste', 10, CURRENT_DATE FROM categorias WHERE tipo = 'despesa' LIMIT 1;
-- 8c) e-mail duplicado
-- INSERT INTO usuarios (nome, email, senha_hash) VALUES ('x', 'demo@lucrai.com.br', 'x');
-- 8d) excluir categoria em uso
-- DELETE FROM categorias WHERE id = (SELECT categoria_id FROM movimentacoes LIMIT 1);

-- 9) Limpeza do usuário de demonstração (apaga categorias e movimentações em cascata).
-- DELETE FROM usuarios WHERE email = 'demo@lucrai.com.br';

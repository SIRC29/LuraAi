-- =============================================================================
-- LucrAI — Dados de DEMONSTRAÇÃO (opcional)
-- -----------------------------------------------------------------------------
-- Não é necessário para o sistema funcionar: as categorias padrão são criadas
-- automaticamente pelo backend quando um usuário se cadastra.
--
-- Este seed cria um usuário de demonstração com categorias e movimentações
-- FICTÍCIAS dos últimos 3 meses, apenas para apresentar o dashboard, os
-- gráficos e o assistente com dados na tela.
--
-- Acesso do usuário de demonstração:
--   e-mail: demo@lucrai.com.br
--   senha:  Demo@12345
--
-- Pode ser executado mais de uma vez: se o usuário já tiver movimentações,
-- nada é duplicado.
-- =============================================================================

DO $seed$
DECLARE
  v_usuario UUID;
  v_hoje    DATE := CURRENT_DATE;
  v_mes     DATE;
  v_fator   NUMERIC;
BEGIN
  -- Hash bcrypt (custo 10) da senha "Demo@12345", gerado com a mesma biblioteca do backend.
  INSERT INTO usuarios (nome, email, senha_hash)
  VALUES ('Padaria Demonstração', 'demo@lucrai.com.br',
          '$2b$10$hvc6yTFoZmXMmTBFhY1L2eJOC0E3lL9Hm5tyjJgDeX9Ag4h44kU4u')
  ON CONFLICT (email) DO NOTHING;

  SELECT id INTO v_usuario FROM usuarios WHERE email = 'demo@lucrai.com.br';

  -- Se já existem movimentações, o seed já rodou: não duplica.
  IF EXISTS (SELECT 1 FROM movimentacoes WHERE usuario_id = v_usuario) THEN
    RAISE NOTICE 'Seed já aplicado para o usuário de demonstração.';
    RETURN;
  END IF;

  -- Categorias padrão (as mesmas que o backend cria no cadastro).
  INSERT INTO categorias (usuario_id, nome, tipo) VALUES
    (v_usuario, 'Vendas',        'receita'),
    (v_usuario, 'Serviços',      'receita'),
    (v_usuario, 'Produtos',      'receita'),
    (v_usuario, 'Investimentos', 'receita'),
    (v_usuario, 'Outros',        'receita'),
    (v_usuario, 'Aluguel',       'despesa'),
    (v_usuario, 'Energia',       'despesa'),
    (v_usuario, 'Água',          'despesa'),
    (v_usuario, 'Internet',      'despesa'),
    (v_usuario, 'Funcionários',  'despesa'),
    (v_usuario, 'Fornecedores',  'despesa'),
    (v_usuario, 'Transporte',    'despesa'),
    (v_usuario, 'Marketing',     'despesa'),
    (v_usuario, 'Impostos',      'despesa'),
    (v_usuario, 'Manutenção',    'despesa'),
    (v_usuario, 'Outros',        'despesa')
  ON CONFLICT (usuario_id, nome, tipo) DO NOTHING;

  -- Movimentações dos últimos 3 meses (i = 0 mês atual, 1 anterior, 2 retrasado).
  FOR i IN 0..2 LOOP
    v_mes   := (DATE_TRUNC('month', v_hoje) - (i || ' month')::INTERVAL)::DATE;
    v_fator := 1 - (i * 0.08);  -- receitas crescem um pouco a cada mês (evolução no gráfico)

    INSERT INTO movimentacoes (usuario_id, categoria_id, tipo, descricao, valor, data)
    SELECT v_usuario, c.id, 'receita', d.descricao, ROUND(d.valor * v_fator, 2), v_mes + (d.dia - 1)
    FROM (VALUES
      ('Vendas',   'Vendas da semana 1',        4200.00, 5),
      ('Vendas',   'Vendas da semana 2',        3950.00, 12),
      ('Vendas',   'Vendas da semana 3',        4480.00, 19),
      ('Vendas',   'Vendas da semana 4',        4100.00, 26),
      ('Serviços', 'Encomenda de bolo (festa)',  650.00, 9),
      ('Produtos', 'Venda de café em grãos',     380.00, 16)
    ) AS d(categoria, descricao, valor, dia)
    JOIN categorias c ON c.usuario_id = v_usuario AND c.tipo = 'receita' AND c.nome = d.categoria
    WHERE v_mes + (d.dia - 1) <= v_hoje;

    -- Fornecedores sobe 10% a cada mês para a análise apontar "categoria em alta".
    INSERT INTO movimentacoes (usuario_id, categoria_id, tipo, descricao, valor, data)
    SELECT v_usuario, c.id, 'despesa', d.descricao,
           ROUND(d.valor * (CASE WHEN d.categoria = 'Fornecedores' THEN 1 + (2 - i) * 0.10 ELSE 1 END), 2),
           v_mes + (d.dia - 1)
    FROM (VALUES
      ('Aluguel',      'Aluguel da loja',               2500.00, 4),
      ('Energia',      'Conta de luz',                   890.00, 11),
      ('Água',         'Conta de água',                  160.00, 11),
      ('Internet',     'Internet e telefone',            150.00, 7),
      ('Funcionários', 'Salários',                      4800.00, 4),
      ('Fornecedores', 'Farinha, açúcar e insumos',     3100.00, 2),
      ('Fornecedores', 'Reposição de embalagens',        420.00, 17),
      ('Transporte',   'Combustível das entregas',       310.00, 14),
      ('Marketing',    'Impulsionamento no Instagram',   200.00, 8),
      ('Impostos',     'Simples Nacional',               780.00, 19),
      ('Manutenção',   'Manutenção do forno',            350.00, 21)
    ) AS d(categoria, descricao, valor, dia)
    JOIN categorias c ON c.usuario_id = v_usuario AND c.tipo = 'despesa' AND c.nome = d.categoria
    WHERE v_mes + (d.dia - 1) <= v_hoje;
  END LOOP;

  RAISE NOTICE 'Seed de demonstração aplicado para o usuário %', v_usuario;
END $seed$;

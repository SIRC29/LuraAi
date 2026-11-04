-- Substitua pelo UUID de um usuário cadastrado.
SELECT id,nome,email,criado_em FROM usuarios;
SELECT c.nome,c.tipo,COUNT(m.id) AS quantidade,COALESCE(SUM(m.valor),0) AS total
FROM categorias c LEFT JOIN movimentacoes m ON m.categoria_id=c.id
WHERE c.usuario_id='UUID_DO_USUARIO'
GROUP BY c.id,c.nome,c.tipo ORDER BY c.tipo,c.nome;
SELECT tipo,SUM(valor) AS total FROM movimentacoes
WHERE usuario_id='UUID_DO_USUARIO' GROUP BY tipo;

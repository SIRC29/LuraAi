const db = require('../config/db');

exports.listar = async (userId, filtros={}) => {
  const params=[userId]; let where='m.usuario_id=$1';
  if (filtros.tipo && ['receita','despesa'].includes(filtros.tipo)) { params.push(filtros.tipo); where+=` AND m.tipo=$${params.length}`; }
  if (filtros.categoria_id) { params.push(filtros.categoria_id); where+=` AND m.categoria_id=$${params.length}`; }
  if (filtros.inicio) { params.push(filtros.inicio); where+=` AND m.data >= $${params.length}`; }
  if (filtros.fim) { params.push(filtros.fim); where+=` AND m.data <= $${params.length}`; }
  return (await db.query(`SELECT m.id,m.categoria_id,m.tipo,m.descricao,m.valor,m.data,m.criado_em,m.atualizado_em,c.nome AS categoria
    FROM movimentacoes m JOIN categorias c ON c.id=m.categoria_id WHERE ${where} ORDER BY m.data DESC,m.criado_em DESC`,params)).rows;
};
exports.buscar = async (userId,id) => (await db.query(
  'SELECT id,categoria_id,tipo,descricao,valor,data FROM movimentacoes WHERE id=$1 AND usuario_id=$2',[id,userId]
)).rows[0];
exports.criar = async (userId,d) => (await db.query(
  `INSERT INTO movimentacoes(usuario_id,categoria_id,tipo,descricao,valor,data)
   SELECT $1,c.id,$3,$4,$5,$6 FROM categorias c WHERE c.id=$2 AND c.usuario_id=$1 AND c.tipo=$3
   RETURNING id,categoria_id,tipo,descricao,valor,data`,
  [userId,d.categoria_id,d.tipo,d.descricao.trim(),d.valor,d.data]
)).rows[0];
exports.atualizar = async (userId,id,d) => (await db.query(
  `UPDATE movimentacoes m SET categoria_id=c.id,tipo=$3,descricao=$4,valor=$5,data=$6,atualizado_em=NOW()
   FROM categorias c WHERE m.id=$1 AND m.usuario_id=$2 AND c.id=$7 AND c.usuario_id=$2 AND c.tipo=$3
   RETURNING m.id,m.categoria_id,m.tipo,m.descricao,m.valor,m.data`,
  [id,userId,d.tipo,d.descricao.trim(),d.valor,d.data,d.categoria_id]
)).rows[0];
exports.excluir = async (userId,id) => (await db.query(
  'DELETE FROM movimentacoes WHERE id=$1 AND usuario_id=$2 RETURNING id',[id,userId]
)).rowCount;

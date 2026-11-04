const db = require('../config/db');
exports.listar = async (userId) => (await db.query(
  'SELECT id,nome,tipo,criado_em FROM categorias WHERE usuario_id=$1 ORDER BY tipo,nome', [userId]
)).rows;
exports.criar = async (userId, { nome, tipo }) => (await db.query(
  'INSERT INTO categorias(usuario_id,nome,tipo) VALUES($1,$2,$3) RETURNING id,nome,tipo,criado_em',
  [userId, nome.trim(), tipo]
)).rows[0];
exports.atualizar = async (userId, id, { nome, tipo }) => (await db.query(
  'UPDATE categorias SET nome=$1,tipo=$2 WHERE id=$3 AND usuario_id=$4 RETURNING id,nome,tipo',
  [nome.trim(), tipo, id, userId]
)).rows[0];
exports.excluir = async (userId, id) => (await db.query(
  'DELETE FROM categorias WHERE id=$1 AND usuario_id=$2 RETURNING id', [id,userId]
)).rowCount;

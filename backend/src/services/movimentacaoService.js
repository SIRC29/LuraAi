// -----------------------------------------------------------------------------
// Service de movimentações (receitas e despesas).
// Regras garantidas aqui e também no banco (chave composta):
//   - a movimentação pertence ao usuário autenticado;
//   - a categoria precisa ser do mesmo usuário e do mesmo tipo da movimentação;
//   - valor sempre maior que zero.
// -----------------------------------------------------------------------------
const db = require('../config/db');
const { ErroApp } = require('../utils/erros');

const CAMPOS = `m.id, m.categoria_id, c.nome AS categoria, m.tipo, m.descricao, m.valor, m.data,
                m.criado_em, m.atualizado_em`;

async function listar(usuarioId, filtros = {}) {
  const parametros = [usuarioId];
  const condicoes = ['m.usuario_id = $1'];

  if (filtros.tipo) {
    parametros.push(filtros.tipo);
    condicoes.push(`m.tipo = $${parametros.length}`);
  }
  if (filtros.categoria_id) {
    parametros.push(filtros.categoria_id);
    condicoes.push(`m.categoria_id = $${parametros.length}`);
  }
  if (filtros.inicio) {
    parametros.push(filtros.inicio);
    condicoes.push(`m.data >= $${parametros.length}`);
  }
  if (filtros.fim) {
    parametros.push(filtros.fim);
    condicoes.push(`m.data <= $${parametros.length}`);
  }

  let limite = '';
  if (filtros.limite) {
    parametros.push(filtros.limite);
    limite = ` LIMIT $${parametros.length}`;
  }

  const resultado = await db.query(
    `SELECT ${CAMPOS}
     FROM movimentacoes m
     JOIN categorias c ON c.id = m.categoria_id
     WHERE ${condicoes.join(' AND ')}
     ORDER BY m.data DESC, m.criado_em DESC${limite}`,
    parametros
  );
  return resultado.rows;
}

async function buscar(usuarioId, id) {
  const resultado = await db.query(
    `SELECT ${CAMPOS}
     FROM movimentacoes m
     JOIN categorias c ON c.id = m.categoria_id
     WHERE m.id = $1 AND m.usuario_id = $2`,
    [id, usuarioId]
  );
  if (resultado.rowCount === 0) throw new ErroApp('Movimentação não encontrada.', 404);
  return resultado.rows[0];
}

// Confere que a categoria existe, é do usuário e tem o mesmo tipo da movimentação.
async function validarCategoria(usuarioId, categoriaId, tipo) {
  const resultado = await db.query('SELECT tipo FROM categorias WHERE id = $1 AND usuario_id = $2', [categoriaId, usuarioId]);
  if (resultado.rowCount === 0) throw new ErroApp('Categoria não encontrada.', 422);
  if (resultado.rows[0].tipo !== tipo) {
    throw new ErroApp(`A categoria escolhida é de ${resultado.rows[0].tipo}, mas a movimentação é de ${tipo}.`, 422);
  }
}

async function criar(usuarioId, dados) {
  await validarCategoria(usuarioId, dados.categoria_id, dados.tipo);
  const resultado = await db.query(
    `INSERT INTO movimentacoes (usuario_id, categoria_id, tipo, descricao, valor, data)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [usuarioId, dados.categoria_id, dados.tipo, dados.descricao, dados.valor, dados.data]
  );
  return buscar(usuarioId, resultado.rows[0].id);
}

async function atualizar(usuarioId, id, dados) {
  await buscar(usuarioId, id); // 404 se não for do usuário
  await validarCategoria(usuarioId, dados.categoria_id, dados.tipo);
  await db.query(
    `UPDATE movimentacoes
     SET categoria_id = $1, tipo = $2, descricao = $3, valor = $4, data = $5
     WHERE id = $6 AND usuario_id = $7`,
    [dados.categoria_id, dados.tipo, dados.descricao, dados.valor, dados.data, id, usuarioId]
  );
  return buscar(usuarioId, id);
}

async function excluir(usuarioId, id) {
  const resultado = await db.query('DELETE FROM movimentacoes WHERE id = $1 AND usuario_id = $2', [id, usuarioId]);
  if (resultado.rowCount === 0) throw new ErroApp('Movimentação não encontrada.', 404);
}

module.exports = { listar, buscar, criar, atualizar, excluir };

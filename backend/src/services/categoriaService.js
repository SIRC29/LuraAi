// -----------------------------------------------------------------------------
// Service de categorias. Toda consulta filtra por usuario_id: um usuário
// nunca enxerga nem altera categorias de outro.
// -----------------------------------------------------------------------------
const db = require('../config/db');
const { ErroApp } = require('../utils/erros');

async function listar(usuarioId, { tipo = null } = {}) {
  const parametros = [usuarioId];
  let filtroTipo = '';
  if (tipo) {
    parametros.push(tipo);
    filtroTipo = ' AND c.tipo = $2';
  }

  const resultado = await db.query(
    `SELECT c.id, c.nome, c.tipo, c.criado_em,
            COUNT(m.id)::int AS quantidade_movimentacoes
     FROM categorias c
     LEFT JOIN movimentacoes m ON m.categoria_id = c.id
     WHERE c.usuario_id = $1${filtroTipo}
     GROUP BY c.id
     ORDER BY c.tipo, c.nome`,
    parametros
  );
  return resultado.rows;
}

async function criar(usuarioId, { nome, tipo }) {
  await garantirNomeDisponivel(usuarioId, nome, tipo);
  const resultado = await db.query(
    `INSERT INTO categorias (usuario_id, nome, tipo)
     VALUES ($1, $2, $3)
     RETURNING id, nome, tipo, criado_em`,
    [usuarioId, nome, tipo]
  );
  return { ...resultado.rows[0], quantidade_movimentacoes: 0 };
}

async function atualizar(usuarioId, id, { nome, tipo }) {
  const atual = await buscar(usuarioId, id);

  // Trocar o tipo de uma categoria que já tem movimentações quebraria a regra
  // "movimentação e categoria têm o mesmo tipo" (a chave composta do banco).
  if (atual.tipo !== tipo && atual.quantidade_movimentacoes > 0) {
    throw new ErroApp('Não é possível mudar o tipo de uma categoria que já possui movimentações.', 409);
  }

  await garantirNomeDisponivel(usuarioId, nome, tipo, id);
  const resultado = await db.query(
    `UPDATE categorias SET nome = $1, tipo = $2
     WHERE id = $3 AND usuario_id = $4
     RETURNING id, nome, tipo, criado_em`,
    [nome, tipo, id, usuarioId]
  );
  return { ...resultado.rows[0], quantidade_movimentacoes: atual.quantidade_movimentacoes };
}

async function excluir(usuarioId, id) {
  const atual = await buscar(usuarioId, id);
  if (atual.quantidade_movimentacoes > 0) {
    throw new ErroApp(
      `Esta categoria possui ${atual.quantidade_movimentacoes} movimentação(ões). Mova ou exclua as movimentações antes de removê-la.`,
      409
    );
  }
  await db.query('DELETE FROM categorias WHERE id = $1 AND usuario_id = $2', [id, usuarioId]);
}

async function buscar(usuarioId, id) {
  const resultado = await db.query(
    `SELECT c.id, c.nome, c.tipo, c.criado_em, COUNT(m.id)::int AS quantidade_movimentacoes
     FROM categorias c
     LEFT JOIN movimentacoes m ON m.categoria_id = c.id
     WHERE c.id = $1 AND c.usuario_id = $2
     GROUP BY c.id`,
    [id, usuarioId]
  );
  if (resultado.rowCount === 0) throw new ErroApp('Categoria não encontrada.', 404);
  return resultado.rows[0];
}

async function garantirNomeDisponivel(usuarioId, nome, tipo, ignorarId = null) {
  const resultado = await db.query(
    `SELECT id FROM categorias
     WHERE usuario_id = $1 AND LOWER(nome) = LOWER($2) AND tipo = $3 AND ($4::uuid IS NULL OR id <> $4)`,
    [usuarioId, nome, tipo, ignorarId]
  );
  if (resultado.rowCount > 0) {
    throw new ErroApp(`Já existe uma categoria de ${tipo} chamada "${nome}".`, 409);
  }
}

module.exports = { listar, criar, atualizar, excluir, buscar };

// -----------------------------------------------------------------------------
// Middleware de autenticação JWT.
// Espera o cabeçalho "Authorization: Bearer <token>". Confere a assinatura,
// busca o usuário no banco (garante que ainda existe) e coloca em req.usuario.
// -----------------------------------------------------------------------------
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { env } = require('../config/env');
const { falha } = require('../utils/http');

async function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization || '';
  const token = cabecalho.startsWith('Bearer ') ? cabecalho.slice(7).trim() : null;

  if (!token) return falha(res, 'Token não informado. Faça login para continuar.', 401);

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch (erro) {
    const mensagem = erro.name === 'TokenExpiredError' ? 'Sessão expirada. Faça login novamente.' : 'Token inválido.';
    return falha(res, mensagem, 401);
  }

  try {
    const resultado = await db.query('SELECT id, nome, email FROM usuarios WHERE id = $1', [payload.sub]);
    if (resultado.rowCount === 0) return falha(res, 'Usuário não encontrado.', 401);
    req.usuario = resultado.rows[0];
    return next();
  } catch (erro) {
    return next(erro);
  }
}

module.exports = autenticar;

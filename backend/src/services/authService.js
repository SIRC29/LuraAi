// -----------------------------------------------------------------------------
// Service de autenticação: cadastro, login e geração do token JWT.
// -----------------------------------------------------------------------------
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { env } = require('../config/env');
const { CATEGORIAS_PADRAO } = require('../config/categoriasPadrao');
const { ErroApp } = require('../utils/erros');

const CUSTO_BCRYPT = 12;

// Cria o usuário e as categorias padrão numa única transação.
async function registrar({ nome, email, senha }) {
  const existente = await db.query('SELECT id FROM usuarios WHERE email = $1', [email]);
  if (existente.rowCount > 0) {
    throw new ErroApp('Este e-mail já está cadastrado.', 409);
  }

  const senhaHash = await bcrypt.hash(senha, CUSTO_BCRYPT);

  return db.transacao(async (cliente) => {
    const resultado = await cliente.query(
      `INSERT INTO usuarios (nome, email, senha_hash)
       VALUES ($1, $2, $3)
       RETURNING id, nome, email, criado_em`,
      [nome, email, senhaHash]
    );
    const usuario = resultado.rows[0];

    // Categorias iniciais para o usuário já conseguir lançar movimentações.
    for (const categoria of CATEGORIAS_PADRAO) {
      await cliente.query(
        'INSERT INTO categorias (usuario_id, nome, tipo) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [usuario.id, categoria.nome, categoria.tipo]
      );
    }

    return usuario;
  });
}

async function entrar({ email, senha }) {
  const resultado = await db.query('SELECT id, nome, email, senha_hash FROM usuarios WHERE email = $1', [email]);
  const usuario = resultado.rows[0];

  // Mesma mensagem para e-mail inexistente e senha errada: não revela qual dos dois falhou.
  const senhaConfere = usuario ? await bcrypt.compare(senha, usuario.senha_hash) : false;
  if (!usuario || !senhaConfere) {
    throw new ErroApp('E-mail ou senha incorretos.', 401);
  }

  return {
    token: gerarToken(usuario),
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
  };
}

function gerarToken(usuario) {
  return jwt.sign({ sub: usuario.id }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

module.exports = { registrar, entrar, gerarToken };

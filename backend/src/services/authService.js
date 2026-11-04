const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

async function register({ nome, email, senha }) {
  const exists = await db.query('SELECT id FROM usuarios WHERE email = $1', [email.toLowerCase()]);
  if (exists.rowCount) {
    const error = new Error('Este e-mail já está cadastrado.'); error.status = 409; throw error;
  }
  const senha_hash = await bcrypt.hash(senha, 12);
  const result = await db.query(
    'INSERT INTO usuarios (nome,email,senha_hash) VALUES ($1,$2,$3) RETURNING id,nome,email,criado_em',
    [nome.trim(), email.toLowerCase(), senha_hash]
  );
  return result.rows[0];
}
async function login({ email, senha }) {
  const result = await db.query('SELECT * FROM usuarios WHERE email = $1', [email.toLowerCase()]);
  if (!result.rowCount || !(await bcrypt.compare(senha, result.rows[0].senha_hash))) {
    const error = new Error('E-mail ou senha incorretos.'); error.status = 401; throw error;
  }
  const user = result.rows[0];
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
  return { token, usuario: { id: user.id, nome: user.nome, email: user.email } };
}
module.exports = { register, login };

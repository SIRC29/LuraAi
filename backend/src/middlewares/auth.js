const jwt = require('jsonwebtoken');
const db = require('../config/db');

module.exports = async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ success: false, error: { message: 'Token não informado.' } });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const result = await db.query('SELECT id, nome, email FROM usuarios WHERE id = $1', [payload.sub]);
    if (!result.rowCount) return res.status(401).json({ success: false, error: { message: 'Usuário não encontrado.' } });
    req.user = result.rows[0];
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: { message: 'Token inválido ou expirado.' } });
  }
};

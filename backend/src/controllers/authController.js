const service = require('../services/authService');
const { success, fail } = require('../utils/http');
exports.register = async (req, res, next) => {
  try {
    const { nome, email, senha } = req.body;
    if (!nome || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !senha || senha.length < 8)
      return fail(res, 'Informe nome, e-mail válido e senha com pelo menos 8 caracteres.');
    const user = await service.register({ nome, email, senha });
    return success(res, user, 'Cadastro realizado.', 201);
  } catch (e) { next(e); }
};
exports.login = async (req, res, next) => {
  try {
    const { email, senha } = req.body;
    if (!email || !senha) return fail(res, 'Informe e-mail e senha.');
    return success(res, await service.login({ email, senha }), 'Login realizado.');
  } catch (e) { next(e); }
};
exports.me = (req, res) => success(res, { usuario: req.user });

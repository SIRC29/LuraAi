// -----------------------------------------------------------------------------
// Controller de autenticação: valida a entrada, chama o service, responde.
// -----------------------------------------------------------------------------
const authService = require('../services/authService');
const { sucesso, falha } = require('../utils/http');
const { validarCadastro, validarLogin } = require('../utils/validacao');

async function registrar(req, res, next) {
  try {
    const { erros, dados } = validarCadastro(req.body);
    if (erros.length) return falha(res, erros[0], 400, erros);

    const usuario = await authService.registrar(dados);
    return sucesso(res, { usuario }, 'Cadastro realizado com sucesso.', 201);
  } catch (erro) {
    return next(erro);
  }
}

async function entrar(req, res, next) {
  try {
    const { erros, dados } = validarLogin(req.body);
    if (erros.length) return falha(res, erros[0], 400, erros);

    const sessao = await authService.entrar(dados);
    return sucesso(res, sessao, 'Login realizado com sucesso.');
  } catch (erro) {
    return next(erro);
  }
}

// req.usuario foi preenchido pelo middleware de autenticação.
function eu(req, res) {
  return sucesso(res, { usuario: req.usuario });
}

module.exports = { registrar, entrar, eu };

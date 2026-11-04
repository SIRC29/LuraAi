// -----------------------------------------------------------------------------
// Controller do assistente: POST /api/assistente/perguntar
// Corpo: { pergunta, inicio?, fim? }  (período opcional, mesmo formato do dashboard)
// -----------------------------------------------------------------------------
const assistenteService = require('../services/assistenteService');
const { sucesso, falha } = require('../utils/http');
const { validarPergunta } = require('../utils/validacao');

async function perguntar(req, res, next) {
  try {
    const { erros, dados } = validarPergunta(req.body);
    if (erros.length) return falha(res, erros[0], 400, erros);

    const resposta = await assistenteService.perguntar(req.usuario.id, dados);
    return sucesso(res, resposta);
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { perguntar };

// -----------------------------------------------------------------------------
// Controller do dashboard: GET /api/dashboard?inicio=AAAA-MM-DD&fim=AAAA-MM-DD
// Sem inicio/fim devolve todo o histórico do usuário.
// -----------------------------------------------------------------------------
const dashboardService = require('../services/dashboardService');
const { sucesso, falha } = require('../utils/http');
const { validarPeriodo } = require('../utils/validacao');

async function obter(req, res, next) {
  try {
    const { erros, dados } = validarPeriodo(req.query);
    if (erros.length) return falha(res, erros[0], 400, erros);

    const dashboard = await dashboardService.obter(req.usuario.id, dados);
    return sucesso(res, dashboard);
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { obter };

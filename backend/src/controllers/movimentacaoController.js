// -----------------------------------------------------------------------------
// Controller de movimentações.
// -----------------------------------------------------------------------------
const movimentacaoService = require('../services/movimentacaoService');
const { sucesso, falha } = require('../utils/http');
const { validarMovimentacao, validarFiltrosMovimentacoes, ehUuid } = require('../utils/validacao');

async function listar(req, res, next) {
  try {
    const { erros, dados } = validarFiltrosMovimentacoes(req.query);
    if (erros.length) return falha(res, erros[0], 400, erros);

    const movimentacoes = await movimentacaoService.listar(req.usuario.id, dados);
    return sucesso(res, movimentacoes);
  } catch (erro) {
    return next(erro);
  }
}

async function buscar(req, res, next) {
  try {
    if (!ehUuid(req.params.id)) return falha(res, 'Movimentação não encontrada.', 404);

    const movimentacao = await movimentacaoService.buscar(req.usuario.id, req.params.id);
    return sucesso(res, movimentacao);
  } catch (erro) {
    return next(erro);
  }
}

async function criar(req, res, next) {
  try {
    const { erros, dados } = validarMovimentacao(req.body);
    if (erros.length) return falha(res, erros[0], 400, erros);

    const movimentacao = await movimentacaoService.criar(req.usuario.id, dados);
    return sucesso(res, movimentacao, 'Movimentação registrada.', 201);
  } catch (erro) {
    return next(erro);
  }
}

async function atualizar(req, res, next) {
  try {
    if (!ehUuid(req.params.id)) return falha(res, 'Movimentação não encontrada.', 404);
    const { erros, dados } = validarMovimentacao(req.body);
    if (erros.length) return falha(res, erros[0], 400, erros);

    const movimentacao = await movimentacaoService.atualizar(req.usuario.id, req.params.id, dados);
    return sucesso(res, movimentacao, 'Movimentação atualizada.');
  } catch (erro) {
    return next(erro);
  }
}

async function excluir(req, res, next) {
  try {
    if (!ehUuid(req.params.id)) return falha(res, 'Movimentação não encontrada.', 404);

    await movimentacaoService.excluir(req.usuario.id, req.params.id);
    return sucesso(res, null, 'Movimentação excluída.');
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { listar, buscar, criar, atualizar, excluir };

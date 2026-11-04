// -----------------------------------------------------------------------------
// Controller de categorias.
// -----------------------------------------------------------------------------
const categoriaService = require('../services/categoriaService');
const { sucesso, falha } = require('../utils/http');
const { validarCategoria, ehTipo, ehUuid } = require('../utils/validacao');

async function listar(req, res, next) {
  try {
    const tipo = req.query.tipo || null;
    if (tipo && !ehTipo(tipo)) return falha(res, "O filtro de tipo deve ser 'receita' ou 'despesa'.");

    const categorias = await categoriaService.listar(req.usuario.id, { tipo });
    return sucesso(res, categorias);
  } catch (erro) {
    return next(erro);
  }
}

async function criar(req, res, next) {
  try {
    const { erros, dados } = validarCategoria(req.body);
    if (erros.length) return falha(res, erros[0], 400, erros);

    const categoria = await categoriaService.criar(req.usuario.id, dados);
    return sucesso(res, categoria, 'Categoria criada.', 201);
  } catch (erro) {
    return next(erro);
  }
}

async function atualizar(req, res, next) {
  try {
    if (!ehUuid(req.params.id)) return falha(res, 'Categoria não encontrada.', 404);
    const { erros, dados } = validarCategoria(req.body);
    if (erros.length) return falha(res, erros[0], 400, erros);

    const categoria = await categoriaService.atualizar(req.usuario.id, req.params.id, dados);
    return sucesso(res, categoria, 'Categoria atualizada.');
  } catch (erro) {
    return next(erro);
  }
}

async function excluir(req, res, next) {
  try {
    if (!ehUuid(req.params.id)) return falha(res, 'Categoria não encontrada.', 404);

    await categoriaService.excluir(req.usuario.id, req.params.id);
    return sucesso(res, null, 'Categoria excluída.');
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { listar, criar, atualizar, excluir };

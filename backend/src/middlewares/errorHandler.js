// -----------------------------------------------------------------------------
// Tratamento centralizado de erros (último middleware do app).
// Converte cada tipo de erro numa resposta JSON padronizada, sem vazar
// detalhes internos (SQL, stack, nomes de tabelas) para o cliente.
// -----------------------------------------------------------------------------
const { env } = require('../config/env');
const { falha } = require('../utils/http');

// Códigos de erro do PostgreSQL que viram respostas amigáveis.
const ERROS_POSTGRES = {
  '23505': { status: 409, mensagem: 'Já existe um registro com esses dados.' },
  '23503': { status: 409, mensagem: 'Este registro está em uso e não pode ser removido ou alterado.' },
  '23514': { status: 400, mensagem: 'Os dados informados violam uma regra do sistema.' },
  '22P02': { status: 400, mensagem: 'Identificador inválido.' },
  '22001': { status: 400, mensagem: 'Um dos campos ultrapassa o tamanho permitido.' },
};

// eslint-disable-next-line no-unused-vars
function errorHandler(erro, req, res, next) {
  // Erro esperado da aplicação (ErroApp)
  if (erro.name === 'ErroApp') {
    return falha(res, erro.message, erro.status, erro.detalhes);
  }

  // JSON malformado no corpo da requisição (express.json)
  if (erro.type === 'entity.parse.failed') {
    return falha(res, 'Corpo da requisição inválido: envie um JSON válido.', 400);
  }
  if (erro.type === 'entity.too.large') {
    return falha(res, 'Corpo da requisição muito grande.', 413);
  }

  // Erros conhecidos do PostgreSQL
  const conhecido = ERROS_POSTGRES[erro.code];
  if (conhecido) {
    return falha(res, conhecido.mensagem, conhecido.status);
  }

  // Banco fora do ar / credenciais erradas
  if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', '28P01', '3D000', '57P01'].includes(erro.code)) {
    console.error('Falha ao acessar o banco de dados:', erro.message);
    return falha(res, 'Banco de dados indisponível no momento. Tente novamente em instantes.', 503);
  }

  // Qualquer outra coisa é bug ou falha inesperada: registra e devolve 500 genérico.
  console.error('Erro não tratado:', erro);
  const mensagem = env.NODE_ENV === 'development' ? `Erro interno: ${erro.message}` : 'Erro interno do servidor.';
  return falha(res, mensagem, 500);
}

module.exports = errorHandler;

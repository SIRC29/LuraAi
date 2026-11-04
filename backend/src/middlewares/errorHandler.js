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

  // Banco sem as tabelas: o schema.sql ainda não foi executado.
  if (erro.code === '42P01') {
    console.error('Tabela inexistente no banco:', erro.message);
    return falha(res, 'Banco de dados sem as tabelas do LucrAI. Execute database/schema.sql no SQL Editor do Supabase.', 503);
  }

  // Banco fora do ar, inalcançável ou credenciais erradas
  const ERROS_CONEXAO = {
    ECONNREFUSED: 'o banco recusou a conexão (serviço parado ou porta errada)',
    ENOTFOUND: 'endereço do banco não encontrado (confira o host da DATABASE_URL)',
    EAI_AGAIN: 'falha ao resolver o endereço do banco (DNS)',
    ENETUNREACH: 'rede do banco inalcançável — use o pooler do Supabase (IPv4), não a "Direct connection" (IPv6)',
    ETIMEDOUT: 'tempo esgotado ao conectar (rede ou pooler errado)',
    ECONNRESET: 'conexão com o banco foi interrompida',
    SELF_SIGNED_CERT_IN_CHAIN: 'certificado SSL do banco não aceito (defina DB_SSL=true)',
    '28P01': 'usuário ou senha do banco incorretos (confira a DATABASE_URL)',
    '28000': 'usuário do banco inválido (confira a DATABASE_URL)',
    '3D000': 'banco de dados informado não existe',
    '57P01': 'o banco encerrou a conexão',
    XX000: 'o pooler do Supabase recusou a conexão (confira usuário postgres.<ref> e senha)',
  };
  if (ERROS_CONEXAO[erro.code]) {
    console.error(`Falha ao acessar o banco de dados [${erro.code}]:`, erro.message);
    return falha(res, `Banco de dados indisponível: ${ERROS_CONEXAO[erro.code]}.`, 503);
  }

  // Qualquer outra coisa é bug ou falha inesperada: registra (com código, para
  // aparecer nos logs da Vercel/terminal) e devolve 500 genérico.
  console.error(`Erro não tratado [${erro.code || erro.name || 'sem código'}]:`, erro);
  const mensagem = env.NODE_ENV === 'development' ? `Erro interno: ${erro.message}` : `Erro interno do servidor (${erro.code || erro.name || 'desconhecido'}).`;
  return falha(res, mensagem, 500);
}

module.exports = errorHandler;

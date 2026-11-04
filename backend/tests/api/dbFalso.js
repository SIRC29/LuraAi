// -----------------------------------------------------------------------------
// Banco de dados FALSO para os testes da API (sem PostgreSQL).
// Cada teste registra respostas por trecho do SQL: quando uma consulta contém
// o trecho, devolve as linhas combinadas. Consulta sem resposta registrada
// lança erro — assim nenhum teste "passa por acaso".
// -----------------------------------------------------------------------------
const respostas = [];
const consultasExecutadas = [];

function normalizar(sql) {
  return sql.replace(/\s+/g, ' ').trim();
}

// retorno: { rows, rowCount? } ou função (sql, params) => { rows, rowCount? }
function responder(trecho, retorno) {
  respostas.push({ trecho, retorno });
}

function limpar() {
  respostas.length = 0;
  consultasExecutadas.length = 0;
}

async function query(sql, params = []) {
  const texto = normalizar(sql);
  consultasExecutadas.push({ sql: texto, params });
  if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(texto)) return { rows: [], rowCount: 0 };

  const regra = respostas.find((r) => texto.includes(r.trecho));
  if (!regra) throw new Error(`dbFalso: nenhuma resposta registrada para: ${texto.slice(0, 120)}`);

  const resultado = typeof regra.retorno === 'function' ? regra.retorno(texto, params) : regra.retorno;
  const rows = resultado.rows || [];
  return { rows, rowCount: resultado.rowCount ?? rows.length };
}

async function transacao(trabalho) {
  return trabalho({ query });
}

module.exports = { query, transacao, responder, limpar, consultasExecutadas, testarConexao: async () => new Date(), encerrar: async () => {} };

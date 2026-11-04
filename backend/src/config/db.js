// -----------------------------------------------------------------------------
// Conexão com o PostgreSQL (Supabase)
// Único ponto do sistema que fala com o banco. Toda consulta é parametrizada
// ($1, $2...) — nunca concatene valores do usuário dentro do SQL.
// -----------------------------------------------------------------------------
const { Pool, types } = require('pg');
const { env } = require('./env');

// O driver devolve NUMERIC como string (para não perder precisão) e DATE como
// objeto Date no fuso do servidor (o que desloca o dia). Para o LucrAI:
//   - NUMERIC(14,2) vira número JavaScript (valores financeiros com 2 casas);
//   - DATE fica como texto 'YYYY-MM-DD', exatamente como está no banco.
types.setTypeParser(types.builtins.NUMERIC, (valor) => (valor === null ? null : Number(valor)));
types.setTypeParser(types.builtins.DATE, (valor) => valor);

// O Supabase exige SSL; um PostgreSQL local normalmente não tem.
// DB_SSL=true/false força o comportamento; vazio detecta pelo endereço.
function deveUsarSsl() {
  if (env.DB_SSL === 'true') return true;
  if (env.DB_SSL === 'false') return false;
  return /supabase\.(co|com)/i.test(env.DATABASE_URL);
}

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: deveUsarSsl() ? { rejectUnauthorized: false } : false,
  max: env.DB_POOL_MAX,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (erro) => {
  console.error('Erro inesperado numa conexão ociosa do PostgreSQL:', erro.message);
});

// Executa uma consulta parametrizada.
function query(texto, parametros = []) {
  return pool.query(texto, parametros);
}

// Executa várias consultas dentro de uma transação: ou tudo entra, ou nada entra.
// Uso: await transacao(async (cliente) => { await cliente.query(...); });
async function transacao(trabalho) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const resultado = await trabalho(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (erro) {
    await cliente.query('ROLLBACK');
    throw erro;
  } finally {
    cliente.release();
  }
}

// Usado na subida do servidor para avisar cedo se o banco não responde.
async function testarConexao() {
  const resultado = await pool.query('SELECT NOW() AS agora');
  return resultado.rows[0].agora;
}

function encerrar() {
  return pool.end();
}

module.exports = { query, transacao, testarConexao, encerrar, pool };

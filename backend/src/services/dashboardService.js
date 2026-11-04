// -----------------------------------------------------------------------------
// Service do dashboard e da análise financeira.
// Busca os números brutos no banco (sempre filtrando por usuário e período) e
// aplica as fórmulas de utils/financeiro.js. O assistente de IA reaproveita
// este mesmo resultado como contexto — uma única fonte de verdade.
// -----------------------------------------------------------------------------
const db = require('../config/db');
const financeiro = require('../utils/financeiro');
const { periodoAnterior, descreverPeriodo } = require('../utils/periodo');

// Monta "AND data >= $n AND data <= $m" acrescentando os parâmetros à lista.
function filtroPeriodo(parametros, { inicio, fim }) {
  let sql = '';
  if (inicio) {
    parametros.push(inicio);
    sql += ` AND m.data >= $${parametros.length}`;
  }
  if (fim) {
    parametros.push(fim);
    sql += ` AND m.data <= $${parametros.length}`;
  }
  return sql;
}

async function consultarTotais(usuarioId, periodo) {
  const parametros = [usuarioId];
  const resultado = await db.query(
    `SELECT COALESCE(SUM(m.valor) FILTER (WHERE m.tipo = 'receita'), 0)::float8 AS receitas,
            COALESCE(SUM(m.valor) FILTER (WHERE m.tipo = 'despesa'), 0)::float8 AS despesas,
            COUNT(*)::int AS quantidade
     FROM movimentacoes m
     WHERE m.usuario_id = $1${filtroPeriodo(parametros, periodo)}`,
    parametros
  );
  const linha = resultado.rows[0];
  return { receitas: Number(linha.receitas), despesas: Number(linha.despesas), quantidade: Number(linha.quantidade) };
}

async function consultarPorCategoria(usuarioId, periodo, tipo) {
  const parametros = [usuarioId, tipo];
  const resultado = await db.query(
    `SELECT c.id, c.nome, SUM(m.valor)::float8 AS total, COUNT(*)::int AS quantidade
     FROM movimentacoes m
     JOIN categorias c ON c.id = m.categoria_id
     WHERE m.usuario_id = $1 AND m.tipo = $2${filtroPeriodo(parametros, periodo)}
     GROUP BY c.id, c.nome
     ORDER BY total DESC`,
    parametros
  );
  return resultado.rows.map((linha) => ({ ...linha, total: Number(linha.total) }));
}

async function consultarHistoricoMensal(usuarioId, periodo) {
  const parametros = [usuarioId];
  const resultado = await db.query(
    `SELECT TO_CHAR(DATE_TRUNC('month', m.data), 'YYYY-MM') AS mes,
            COALESCE(SUM(m.valor) FILTER (WHERE m.tipo = 'receita'), 0)::float8 AS receitas,
            COALESCE(SUM(m.valor) FILTER (WHERE m.tipo = 'despesa'), 0)::float8 AS despesas
     FROM movimentacoes m
     WHERE m.usuario_id = $1${filtroPeriodo(parametros, periodo)}
     GROUP BY 1
     ORDER BY 1`,
    parametros
  );
  return resultado.rows.map((linha) => {
    const receitas = Number(linha.receitas);
    const despesas = Number(linha.despesas);
    return { mes: linha.mes, receitas, despesas, resultado: financeiro.calcularResultado(receitas, despesas) };
  });
}

async function consultarRecentes(usuarioId, periodo, limite = 10) {
  const parametros = [usuarioId];
  const filtro = filtroPeriodo(parametros, periodo);
  parametros.push(limite);
  const resultado = await db.query(
    `SELECT m.id, m.tipo, m.descricao, m.valor, m.data, c.nome AS categoria
     FROM movimentacoes m
     JOIN categorias c ON c.id = m.categoria_id
     WHERE m.usuario_id = $1${filtro}
     ORDER BY m.data DESC, m.criado_em DESC
     LIMIT $${parametros.length}`,
    parametros
  );
  return resultado.rows;
}

// Resultado completo do dashboard para um usuário e um período.
async function obter(usuarioId, periodo = {}) {
  const anterior = periodoAnterior(periodo);

  const [totaisBrutos, despesasCat, receitasCat, historicoMensal, recentes, totaisAnteriores, despesasCatAnteriores] =
    await Promise.all([
      consultarTotais(usuarioId, periodo),
      consultarPorCategoria(usuarioId, periodo, 'despesa'),
      consultarPorCategoria(usuarioId, periodo, 'receita'),
      consultarHistoricoMensal(usuarioId, periodo),
      consultarRecentes(usuarioId, periodo),
      anterior ? consultarTotais(usuarioId, anterior) : null,
      anterior ? consultarPorCategoria(usuarioId, anterior, 'despesa') : null,
    ]);

  const totais = financeiro.montarIndicadores({
    receitas: totaisBrutos.receitas,
    despesas: totaisBrutos.despesas,
    quantidadeMovimentacoes: totaisBrutos.quantidade,
  });

  const despesasPorCategoria = financeiro.calcularPercentuais(despesasCat, totais.despesas);
  const receitasPorCategoria = financeiro.calcularPercentuais(receitasCat, totais.receitas);

  // Comparação com o período anterior (só existe quando há período definido).
  let comparacao = null;
  let categoriasEmAlta = [];
  if (anterior && totaisAnteriores) {
    const indicadoresAnteriores = financeiro.montarIndicadores({
      receitas: totaisAnteriores.receitas,
      despesas: totaisAnteriores.despesas,
      quantidadeMovimentacoes: totaisAnteriores.quantidade,
    });
    comparacao = {
      periodoAnterior: anterior,
      anterior: indicadoresAnteriores,
      variacao: {
        receitas: financeiro.calcularVariacao(totais.receitas, indicadoresAnteriores.receitas),
        despesas: financeiro.calcularVariacao(totais.despesas, indicadoresAnteriores.despesas),
      },
    };
    categoriasEmAlta = financeiro.identificarCategoriasEmAlta(despesasPorCategoria, despesasCatAnteriores);
  }

  const insights = financeiro.gerarInsights({ totais, despesasPorCategoria, comparacao, categoriasEmAlta });

  return {
    periodo: { inicio: periodo.inicio || null, fim: periodo.fim || null, descricao: descreverPeriodo(periodo) },
    totais,
    despesasPorCategoria,
    receitasPorCategoria,
    historicoMensal,
    comparacao,
    categoriasEmAlta,
    insights,
    recentes,
  };
}

module.exports = { obter };

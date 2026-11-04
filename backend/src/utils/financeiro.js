// -----------------------------------------------------------------------------
// Regras financeiras do LucrAI (funções puras: sem banco, sem HTTP).
// São as ÚNICAS fórmulas do sistema — dashboard, análise e assistente usam
// estas funções, para que os números batam em todas as telas.
//
//   Resultado  = receitas - despesas          (>0 lucro, <0 prejuízo, =0 equilíbrio)
//   Margem     = resultado / receitas × 100   (sem receitas → null, nunca divide por zero)
//   Percentual = total da categoria / total do tipo × 100 (sem total → null)
//   Variação   = (atual - anterior) / anterior × 100       (sem anterior → null)
// -----------------------------------------------------------------------------
function arredondar(numero) {
  return Math.round((Number(numero) || 0) * 100) / 100;
}

function formatarMoeda(numero) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(numero) || 0);
}

function formatarPercentual(numero) {
  return `${arredondar(numero).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

function calcularResultado(receitas, despesas) {
  return arredondar(receitas - despesas);
}

function classificarSituacao(receitas, despesas, quantidadeMovimentacoes) {
  if (!quantidadeMovimentacoes) return 'sem_dados';
  const resultado = calcularResultado(receitas, despesas);
  if (resultado > 0) return 'lucro';
  if (resultado < 0) return 'prejuizo';
  return 'equilibrio';
}

function calcularMargem(receitas, despesas) {
  if (!(receitas > 0)) return null;
  return arredondar((calcularResultado(receitas, despesas) / receitas) * 100);
}

// Adiciona `percentual` em cada item de uma lista [{ nome, total }].
function calcularPercentuais(itens, totalGeral) {
  return itens.map((item) => ({
    ...item,
    total: arredondar(item.total),
    percentual: totalGeral > 0 ? arredondar((item.total / totalGeral) * 100) : null,
  }));
}

function calcularVariacao(atual, anterior) {
  if (!(anterior > 0)) return null;
  return arredondar(((atual - anterior) / anterior) * 100);
}

// Categorias de despesa cujo gasto cresceu em relação ao período anterior.
// Só faz sentido quando existe histórico anterior; sem ele devolve lista vazia.
function identificarCategoriasEmAlta(categoriasAtuais, categoriasAnteriores) {
  if (!categoriasAnteriores || categoriasAnteriores.length === 0) return [];
  const anterioresPorId = new Map(categoriasAnteriores.map((c) => [c.id, Number(c.total)]));

  return categoriasAtuais
    .map((categoria) => {
      const totalAnterior = anterioresPorId.get(categoria.id) || 0;
      return {
        id: categoria.id,
        nome: categoria.nome,
        totalAtual: arredondar(categoria.total),
        totalAnterior: arredondar(totalAnterior),
        variacaoPercentual: calcularVariacao(categoria.total, totalAnterior),
      };
    })
    .filter((c) => c.variacaoPercentual !== null && c.variacaoPercentual > 0)
    .sort((a, b) => b.variacaoPercentual - a.variacaoPercentual);
}

// Monta os indicadores principais a partir dos totais brutos.
function montarIndicadores({ receitas, despesas, quantidadeMovimentacoes }) {
  const receitasArred = arredondar(receitas);
  const despesasArred = arredondar(despesas);
  return {
    receitas: receitasArred,
    despesas: despesasArred,
    resultado: calcularResultado(receitasArred, despesasArred),
    margem: calcularMargem(receitasArred, despesasArred),
    situacao: classificarSituacao(receitasArred, despesasArred, quantidadeMovimentacoes),
    quantidadeMovimentacoes: Number(quantidadeMovimentacoes) || 0,
  };
}

// Frases da "Análise financeira". Cada item tem tipo: 'fato', 'alerta' ou 'sugestao'.
// Só descreve o que os dados mostram: nada é estimado ou inventado.
function gerarInsights({ totais, despesasPorCategoria = [], comparacao = null, categoriasEmAlta = [] }) {
  const insights = [];
  const { receitas, despesas, resultado, margem, situacao } = totais;

  if (situacao === 'sem_dados') {
    insights.push({ tipo: 'fato', texto: 'Nenhuma movimentação no período. Cadastre receitas e despesas para ver a análise.' });
    return insights;
  }

  // Resultado do período
  if (receitas === 0 && despesas > 0) {
    insights.push({ tipo: 'alerta', texto: `Não houve receitas no período e as despesas somaram ${formatarMoeda(despesas)}.` });
  } else if (situacao === 'lucro') {
    insights.push({ tipo: 'fato', texto: `Lucro de ${formatarMoeda(resultado)} no período: receitas de ${formatarMoeda(receitas)} contra despesas de ${formatarMoeda(despesas)}. Margem de ${formatarPercentual(margem)}.` });
  } else if (situacao === 'prejuizo') {
    insights.push({ tipo: 'alerta', texto: `Prejuízo de ${formatarMoeda(Math.abs(resultado))} no período: as despesas (${formatarMoeda(despesas)}) superaram as receitas (${formatarMoeda(receitas)}).` });
  } else {
    insights.push({ tipo: 'fato', texto: `Receitas e despesas empataram em ${formatarMoeda(receitas)}: o resultado do período foi zero.` });
  }

  // Comprometimento das receitas
  if (receitas > 0 && despesas > 0) {
    const comprometido = (despesas / receitas) * 100;
    if (comprometido >= 90 && comprometido < 100) {
      insights.push({ tipo: 'alerta', texto: `As despesas consomem ${formatarPercentual(comprometido)} das receitas: a margem está apertada.` });
    }
  }

  // Maior categoria de despesa e concentração
  const maior = despesasPorCategoria[0];
  if (maior) {
    insights.push({ tipo: 'fato', texto: `${maior.nome} é a maior despesa: ${formatarMoeda(maior.total)} (${formatarPercentual(maior.percentual)} dos gastos).` });
    if (maior.percentual >= 100) {
      insights.push({ tipo: 'alerta', texto: `Todas as despesas do período estão em ${maior.nome}. Com uma única categoria, a análise fica limitada: registre as demais despesas para enxergar a distribuição real.` });
    } else if (maior.percentual >= 40) {
      insights.push({ tipo: 'alerta', texto: `${formatarPercentual(maior.percentual)} dos gastos estão concentrados em ${maior.nome}; qualquer variação nessa categoria pesa muito no resultado.` });
    }
  }

  // Comparação com o período anterior
  if (comparacao && comparacao.anterior.quantidadeMovimentacoes > 0) {
    const partes = [];
    if (comparacao.variacao.receitas !== null) partes.push(`receitas ${descreverVariacao(comparacao.variacao.receitas)}`);
    if (comparacao.variacao.despesas !== null) partes.push(`despesas ${descreverVariacao(comparacao.variacao.despesas)}`);
    if (partes.length) insights.push({ tipo: 'fato', texto: `Em relação ao período anterior: ${partes.join(' e ')}.` });
  }

  if (categoriasEmAlta.length > 0) {
    const lista = categoriasEmAlta.slice(0, 3).map((c) => `${c.nome} (+${formatarPercentual(c.variacaoPercentual)})`).join(', ');
    insights.push({ tipo: 'alerta', texto: `Gastos em alta em relação ao período anterior: ${lista}.` });
  }

  // Sugestão prática (sempre baseada nos dados acima)
  if (despesasPorCategoria.length >= 2) {
    const principais = despesasPorCategoria.slice(0, 3);
    const soma = principais.reduce((acc, c) => acc + (c.percentual || 0), 0);
    insights.push({ tipo: 'sugestao', texto: `Sugestão: comece revisando ${principais.map((c) => c.nome).join(', ')}, que juntas somam ${formatarPercentual(soma)} das despesas. Reduções nelas têm o maior efeito no resultado.` });
  } else if (situacao === 'prejuizo') {
    insights.push({ tipo: 'sugestao', texto: 'Sugestão: registre todas as receitas e despesas do período para a análise identificar onde o dinheiro está indo.' });
  }

  return insights;
}

function descreverVariacao(percentual) {
  if (percentual > 0) return `subiram ${formatarPercentual(percentual)}`;
  if (percentual < 0) return `caíram ${formatarPercentual(Math.abs(percentual))}`;
  return 'ficaram iguais';
}

module.exports = {
  arredondar,
  formatarMoeda,
  formatarPercentual,
  calcularResultado,
  classificarSituacao,
  calcularMargem,
  calcularPercentuais,
  calcularVariacao,
  identificarCategoriasEmAlta,
  montarIndicadores,
  gerarInsights,
};

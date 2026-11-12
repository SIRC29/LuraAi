// -----------------------------------------------------------------------------
// Gráficos do dashboard (Chart.js). Guarda as instâncias por canvas para
// destruir e redesenhar quando o período muda.
//
// Cores: receita e despesa seguem a semântica do sistema (verde/vermelho).
// As categorias usam uma paleta fixa de 6 cores, validada para daltonismo e
// atribuída sempre na mesma ordem; a partir da 7ª categoria tudo é agrupado
// em "Outras", para o gráfico continuar legível.
// -----------------------------------------------------------------------------
const graficos = (function () {
  const instancias = {};

  const COR_RECEITA = '#15803d';
  const COR_DESPESA = '#dc2626';
  const COR_ANTERIOR = '#b9c6bf';
  const COR_OUTRAS = '#8a968f';
  // Paleta das categorias na temperatura da identidade (verde-tinta, âmbar,
  // menta, barro, ardósia, framboesa), validada para daltonismo; a mesma
  // ordem é usada nas amostras da tabela "Onde o dinheiro está indo".
  const PALETA_CATEGORIAS = ['#136a34', '#eda100', '#2fb58a', '#c0562b', '#6676bd', '#c2498a'];
  const MAXIMO_CATEGORIAS = PALETA_CATEGORIAS.length;

  // Cor da categoria na posição `indice` da lista ordenada (ou "Outras").
  function corCategoria(indice, total) {
    if (total > MAXIMO_CATEGORIAS && indice >= MAXIMO_CATEGORIAS - 1) return COR_OUTRAS;
    return PALETA_CATEGORIAS[indice] || COR_OUTRAS;
  }

  const COR_TEXTO = '#4b5a52';
  const COR_GRADE = '#e3e9e5';
  const FONTE = "'Hanken Grotesk', system-ui, sans-serif";

  function configurarPadroes() {
    if (typeof Chart === 'undefined' || Chart.__lucraiConfigurado) return;
    Chart.defaults.font.family = FONTE;
    Chart.defaults.font.size = 12;
    Chart.defaults.color = COR_TEXTO;
    Chart.defaults.plugins.legend.labels.usePointStyle = false;
    Chart.defaults.plugins.legend.labels.boxWidth = 10;
    Chart.defaults.plugins.legend.labels.boxHeight = 10;
    Chart.defaults.plugins.legend.labels.padding = 14;
    Chart.defaults.plugins.tooltip.backgroundColor = '#0b2e21';
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 6;
    Chart.defaults.plugins.tooltip.titleFont = { family: FONTE, size: 12, weight: '600' };
    Chart.defaults.plugins.tooltip.bodyFont = { family: FONTE, size: 12 };
    Chart.defaults.plugins.tooltip.displayColors = true;
    Chart.defaults.plugins.tooltip.boxPadding = 4;
    Chart.__lucraiConfigurado = true;
  }

  function desenhar(idCanvas, configuracao) {
    const canvas = document.getElementById(idCanvas);
    if (!canvas || typeof Chart === 'undefined') return null;
    configurarPadroes();
    if (instancias[idCanvas]) instancias[idCanvas].destroy();
    instancias[idCanvas] = new Chart(canvas, configuracao);
    return instancias[idCanvas];
  }

  function limpar(idCanvas) {
    if (instancias[idCanvas]) {
      instancias[idCanvas].destroy();
      delete instancias[idCanvas];
    }
  }

  const formatarMoeda = (valor) => ui.formatarMoeda(valor);

  // Eixo de valores: números curtos (R$ 12 mil) para não ocupar o gráfico.
  function abreviarMoeda(valor) {
    const n = Number(valor) || 0;
    const abs = Math.abs(n);
    if (abs >= 1000000) return `${n < 0 ? '-' : ''}R$ ${(abs / 1000000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`;
    if (abs >= 1000) return `${n < 0 ? '-' : ''}R$ ${(abs / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
    return formatarMoeda(n);
  }

  const escalaValores = (eixo) => ({
    beginAtZero: true,
    grid: { color: COR_GRADE, drawTicks: false },
    border: { display: false },
    ticks: { callback: (v) => abreviarMoeda(v), padding: 8, maxTicksLimit: 6 },
    ...eixo,
  });

  const escalaRotulos = {
    grid: { display: false },
    border: { color: COR_GRADE },
    ticks: { padding: 6 },
  };

  // Agrupa a partir da 7ª categoria em "Outras" (soma de totais e percentuais).
  function agruparCategorias(itens) {
    if (itens.length <= MAXIMO_CATEGORIAS) return itens;
    const principais = itens.slice(0, MAXIMO_CATEGORIAS - 1);
    const resto = itens.slice(MAXIMO_CATEGORIAS - 1);
    principais.push({
      nome: `Outras (${resto.length})`,
      total: resto.reduce((soma, c) => soma + c.total, 0),
      percentual: resto.reduce((soma, c) => soma + (c.percentual || 0), 0),
      quantidade: resto.reduce((soma, c) => soma + (c.quantidade || 0), 0),
      agrupada: true,
    });
    return principais;
  }

  // Rosca: participação de cada categoria nas despesas (ou receitas)
  function categorias(idCanvas, itens) {
    if (!itens.length) return limpar(idCanvas);
    const dados = agruparCategorias(itens);
    const cores = dados.map((c, i) => (c.agrupada ? COR_OUTRAS : PALETA_CATEGORIAS[i]));
    return desenhar(idCanvas, {
      type: 'doughnut',
      data: {
        labels: dados.map((c) => c.nome),
        datasets: [{ data: dados.map((c) => c.total), backgroundColor: cores, borderWidth: 2, borderColor: '#ffffff', hoverOffset: 6 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        layout: { padding: 4 },
        plugins: {
          legend: { position: 'right', labels: { font: { size: 12 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const item = dados[ctx.dataIndex];
                return ` ${formatarMoeda(item.total)} · ${ui.formatarPercentual(item.percentual)}`;
              },
            },
          },
        },
      },
    });
  }

  // Barras por mês: receitas x despesas
  function historico(idCanvas, meses) {
    if (!meses.length) return limpar(idCanvas);
    return desenhar(idCanvas, {
      type: 'bar',
      data: {
        labels: meses.map((m) => ui.formatarMes(m.mes)),
        datasets: [
          { label: 'Receitas', data: meses.map((m) => m.receitas), backgroundColor: COR_RECEITA, borderRadius: 4, borderSkipped: 'bottom', maxBarThickness: 36 },
          { label: 'Despesas', data: meses.map((m) => m.despesas), backgroundColor: COR_DESPESA, borderRadius: 4, borderSkipped: 'bottom', maxBarThickness: 36 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatarMoeda(ctx.parsed.y)}` } },
        },
        scales: {
          x: { ...escalaRotulos, stacked: false },
          y: escalaValores(),
        },
        datasets: { bar: { categoryPercentage: 0.6, barPercentage: 0.9 } },
      },
    });
  }

  // Barras horizontais: período atual x anterior (receitas, despesas, resultado)
  function comparacao(idCanvas, totais, comparacaoDados) {
    if (!comparacaoDados || comparacaoDados.anterior.quantidadeMovimentacoes === 0) return limpar(idCanvas);
    const anterior = comparacaoDados.anterior;
    return desenhar(idCanvas, {
      type: 'bar',
      data: {
        labels: ['Receitas', 'Despesas', 'Resultado'],
        datasets: [
          { label: 'Período anterior', data: [anterior.receitas, anterior.despesas, anterior.resultado], backgroundColor: COR_ANTERIOR, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 18 },
          {
            label: 'Período atual',
            data: [totais.receitas, totais.despesas, totais.resultado],
            backgroundColor: [COR_RECEITA, COR_DESPESA, totais.resultado >= 0 ? COR_RECEITA : COR_DESPESA],
            borderRadius: 4,
            borderSkipped: 'start',
            maxBarThickness: 18,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatarMoeda(ctx.parsed.x)}` } },
        },
        scales: {
          x: escalaValores({ beginAtZero: true }),
          y: escalaRotulos,
        },
        datasets: { bar: { categoryPercentage: 0.7, barPercentage: 0.9 } },
      },
    });
  }

  return { categorias, historico, comparacao, limpar, corCategoria };
})();

// -----------------------------------------------------------------------------
// Gráficos do dashboard (Chart.js). Guarda as instâncias por canvas para
// destruir e redesenhar quando o período muda.
// -----------------------------------------------------------------------------
const graficos = (function () {
  const instancias = {};
  const PALETA = ['#15803d', '#dc2626', '#f59e0b', '#0ea5e9', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b', '#84cc16', '#a855f7'];
  const COR_RECEITA = '#15803d';
  const COR_DESPESA = '#dc2626';

  function desenhar(idCanvas, configuracao) {
    const canvas = document.getElementById(idCanvas);
    if (!canvas || typeof Chart === 'undefined') return null;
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

  // Rosca: participação de cada categoria nas despesas (ou receitas)
  function categorias(idCanvas, itens) {
    if (!itens.length) return limpar(idCanvas);
    return desenhar(idCanvas, {
      type: 'doughnut',
      data: {
        labels: itens.map((c) => c.nome),
        datasets: [{ data: itens.map((c) => c.total), backgroundColor: PALETA, borderWidth: 2, borderColor: '#fff' }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '58%',
        plugins: {
          legend: { position: 'right', labels: { boxWidth: 12, font: { size: 12 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const item = itens[ctx.dataIndex];
                return ` ${formatarMoeda(item.total)} (${ui.formatarPercentual(item.percentual)})`;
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
          { label: 'Receitas', data: meses.map((m) => m.receitas), backgroundColor: COR_RECEITA, borderRadius: 6 },
          { label: 'Despesas', data: meses.map((m) => m.despesas), backgroundColor: COR_DESPESA, borderRadius: 6 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatarMoeda(ctx.parsed.y)}` } },
        },
        scales: {
          y: { beginAtZero: true, ticks: { callback: (v) => formatarMoeda(v) } },
        },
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
          { label: 'Período anterior', data: [anterior.receitas, anterior.despesas, anterior.resultado], backgroundColor: '#cbd5d0', borderRadius: 6 },
          { label: 'Período atual', data: [totais.receitas, totais.despesas, totais.resultado], backgroundColor: [COR_RECEITA, COR_DESPESA, totais.resultado >= 0 ? COR_RECEITA : COR_DESPESA], borderRadius: 6 },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatarMoeda(ctx.parsed.x)}` } },
        },
        scales: { x: { ticks: { callback: (v) => formatarMoeda(v) } } },
      },
    });
  }

  return { categorias, historico, comparacao, limpar };
})();

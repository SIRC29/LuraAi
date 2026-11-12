// -----------------------------------------------------------------------------
// Gráficos do dashboard (Chart.js). Guarda as instâncias por canvas para
// destruir e redesenhar quando o período ou o tema muda.
//
// Cores: todas vêm dos tokens do CSS (--receita, --despesa, --cat-1..6,
// --grafico-*), lidos na hora de desenhar; assim o tema escuro troca a paleta
// sem código duplicado. As categorias usam uma paleta fixa de 6 cores,
// validada para daltonismo e atribuída sempre na mesma ordem; a partir da 7ª
// categoria tudo é agrupado em "Outras", para o gráfico continuar legível.
// -----------------------------------------------------------------------------
const graficos = (function () {
  const instancias = {};
  const redesenhos = {};

  // Valores de reserva, iguais aos tokens do tema claro em style.css.
  const RESERVA = {
    receita: '#15803d',
    despesa: '#dc2626',
    anterior: '#b9c6bf',
    outras: '#8a968f',
    texto: '#4b5a52',
    grade: '#e3e9e5',
    tooltip: '#0b2e21',
    folha: '#ffffff',
    categorias: ['#136a34', '#eda100', '#2fb58a', '#c0562b', '#6676bd', '#c2498a'],
  };
  const MAXIMO_CATEGORIAS = RESERVA.categorias.length;
  const FONTE = "'Hanken Grotesk', system-ui, sans-serif";

  function token(nome, reserva) {
    const valor = getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
    return valor || reserva;
  }

  // Cores do tema em vigor, lidas a cada desenho.
  function cores() {
    return {
      receita: token('--receita', RESERVA.receita),
      despesa: token('--despesa', RESERVA.despesa),
      anterior: token('--grafico-anterior', RESERVA.anterior),
      outras: token('--cat-outras', RESERVA.outras),
      texto: token('--grafico-texto', RESERVA.texto),
      grade: token('--grafico-grade', RESERVA.grade),
      tooltip: token('--grafico-tooltip', RESERVA.tooltip),
      folha: token('--folha', RESERVA.folha),
      categorias: RESERVA.categorias.map((reserva, i) => token(`--cat-${i + 1}`, reserva)),
    };
  }

  // Cor da categoria na posição `indice` da lista ordenada (ou "Outras").
  function corCategoria(indice, total) {
    const c = cores();
    if (total > MAXIMO_CATEGORIAS && indice >= MAXIMO_CATEGORIAS - 1) return c.outras;
    return c.categorias[indice] || c.outras;
  }

  function configurarPadroes(c) {
    if (typeof Chart === 'undefined') return;
    Chart.defaults.font.family = FONTE;
    Chart.defaults.font.size = 12;
    Chart.defaults.color = c.texto;
    Chart.defaults.plugins.legend.labels.usePointStyle = false;
    Chart.defaults.plugins.legend.labels.boxWidth = 10;
    Chart.defaults.plugins.legend.labels.boxHeight = 10;
    Chart.defaults.plugins.legend.labels.padding = 14;
    Chart.defaults.plugins.tooltip.backgroundColor = c.tooltip;
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 6;
    Chart.defaults.plugins.tooltip.titleFont = { family: FONTE, size: 12, weight: '600' };
    Chart.defaults.plugins.tooltip.bodyFont = { family: FONTE, size: 12 };
    Chart.defaults.plugins.tooltip.displayColors = true;
    Chart.defaults.plugins.tooltip.boxPadding = 4;
  }

  function desenhar(idCanvas, configuracao, c) {
    const canvas = document.getElementById(idCanvas);
    if (!canvas || typeof Chart === 'undefined') return null;
    configurarPadroes(c);
    if (instancias[idCanvas]) instancias[idCanvas].destroy();
    instancias[idCanvas] = new Chart(canvas, configuracao);
    return instancias[idCanvas];
  }

  function limpar(idCanvas) {
    delete redesenhos[idCanvas];
    if (instancias[idCanvas]) {
      instancias[idCanvas].destroy();
      delete instancias[idCanvas];
    }
  }

  // Redesenha todos os gráficos com as cores do tema atual.
  function atualizarTema() {
    Object.values(redesenhos).forEach((redesenhar) => redesenhar());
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

  const escalaValores = (c, eixo) => ({
    beginAtZero: true,
    grid: { color: c.grade, drawTicks: false },
    border: { display: false },
    ticks: { callback: (v) => abreviarMoeda(v), padding: 8, maxTicksLimit: 6 },
    ...eixo,
  });

  const escalaRotulos = (c) => ({
    grid: { display: false },
    border: { color: c.grade },
    ticks: { padding: 6 },
  });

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
    redesenhos[idCanvas] = () => categorias(idCanvas, itens);
    const c = cores();
    const dados = agruparCategorias(itens);
    const fundos = dados.map((item, i) => (item.agrupada ? c.outras : c.categorias[i]));
    return desenhar(
      idCanvas,
      {
        type: 'doughnut',
        data: {
          labels: dados.map((item) => item.nome),
          datasets: [{ data: dados.map((item) => item.total), backgroundColor: fundos, borderWidth: 2, borderColor: c.folha, hoverOffset: 6 }],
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
      },
      c
    );
  }

  // Barras por mês: receitas x despesas
  function historico(idCanvas, meses) {
    if (!meses.length) return limpar(idCanvas);
    redesenhos[idCanvas] = () => historico(idCanvas, meses);
    const c = cores();
    return desenhar(
      idCanvas,
      {
        type: 'bar',
        data: {
          labels: meses.map((m) => ui.formatarMes(m.mes)),
          datasets: [
            { label: 'Receitas', data: meses.map((m) => m.receitas), backgroundColor: c.receita, borderRadius: 4, borderSkipped: 'bottom', maxBarThickness: 36 },
            { label: 'Despesas', data: meses.map((m) => m.despesas), backgroundColor: c.despesa, borderRadius: 4, borderSkipped: 'bottom', maxBarThickness: 36 },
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
            x: { ...escalaRotulos(c), stacked: false },
            y: escalaValores(c),
          },
          datasets: { bar: { categoryPercentage: 0.6, barPercentage: 0.9 } },
        },
      },
      c
    );
  }

  // Barras horizontais: período atual x anterior (receitas, despesas, resultado)
  function comparacao(idCanvas, totais, comparacaoDados) {
    if (!comparacaoDados || comparacaoDados.anterior.quantidadeMovimentacoes === 0) return limpar(idCanvas);
    redesenhos[idCanvas] = () => comparacao(idCanvas, totais, comparacaoDados);
    const c = cores();
    const anterior = comparacaoDados.anterior;
    return desenhar(
      idCanvas,
      {
        type: 'bar',
        data: {
          labels: ['Receitas', 'Despesas', 'Resultado'],
          datasets: [
            { label: 'Período anterior', data: [anterior.receitas, anterior.despesas, anterior.resultado], backgroundColor: c.anterior, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 18 },
            {
              label: 'Período atual',
              data: [totais.receitas, totais.despesas, totais.resultado],
              backgroundColor: [c.receita, c.despesa, totais.resultado >= 0 ? c.receita : c.despesa],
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
            x: escalaValores(c, { beginAtZero: true }),
            y: escalaRotulos(c),
          },
          datasets: { bar: { categoryPercentage: 0.7, barPercentage: 0.9 } },
        },
      },
      c
    );
  }

  document.addEventListener('lucrai:tema', atualizarTema);

  return { categorias, historico, comparacao, limpar, corCategoria, atualizarTema };
})();

// -----------------------------------------------------------------------------
// Dashboard: indicadores, análise financeira, gráficos e movimentações recentes.
// Todos os números vêm prontos do backend (GET /api/dashboard); aqui só exibimos.
// -----------------------------------------------------------------------------
(function () {
  const selectPeriodo = document.querySelector('#periodo');
  const blocoPersonalizado = document.querySelector('#periodo-personalizado');
  const inputInicio = document.querySelector('#inicio');
  const inputFim = document.querySelector('#fim');
  const mensagem = document.querySelector('#mensagem');
  const CHAVE_PERIODO = 'lucrai_periodo';
  let ultimosDados = null; // para redesenhar as amostras de cor quando o tema muda

  const el = (seletor) => document.querySelector(seletor);
  const { escapeHtml, formatarMoeda, formatarPercentual, formatarData } = ui;

  function periodoSelecionado() {
    const opcao = selectPeriodo.value;
    if (opcao === 'personalizado') return { inicio: inputInicio.value, fim: inputFim.value };
    return ui.intervaloPeriodo(opcao);
  }

  function renderizarIndicadores(d) {
    const t = d.totais;
    el('#receitas').textContent = formatarMoeda(t.receitas);
    el('#despesas').textContent = formatarMoeda(t.despesas);
    el('#resultado').textContent = formatarMoeda(t.resultado);
    el('#margem').textContent = t.margem === null ? 'Não disponível' : formatarPercentual(t.margem);

    const cartaoResultado = el('#cartao-resultado');
    cartaoResultado.classList.toggle('positivo', t.resultado > 0);
    cartaoResultado.classList.toggle('negativo', t.resultado < 0);

    const rotulos = { lucro: 'Lucro no período', prejuizo: 'Prejuízo no período', equilibrio: 'Equilíbrio (resultado zero)', sem_dados: 'Sem movimentações' };
    el('#resultado-legenda').textContent = rotulos[t.situacao] || '';
    el('#receitas-legenda').textContent = `${t.quantidadeMovimentacoes} ${t.quantidadeMovimentacoes === 1 ? 'lançamento' : 'lançamentos'}`;
    el('#despesas-legenda').textContent = d.despesasPorCategoria[0] ? `Maior: ${d.despesasPorCategoria[0].nome}` : 'Nenhuma despesa';
    el('#margem-legenda').textContent = t.margem === null ? 'Sem receitas para calcular' : 'Resultado ÷ receitas';
    el('#descricao-periodo').textContent = `Período: ${d.periodo.descricao}`;

    // Régua da margem: preenche de 0 a 100% (margens negativas ficam em vermelho).
    const regua = el('#margem-regua');
    const barra = el('#margem-barra');
    if (regua && barra) {
      const margem = t.margem === null ? 0 : Math.abs(t.margem);
      barra.style.transform = `scaleX(${Math.min(100, Math.max(0, margem)) / 100})`;
      regua.classList.toggle('negativa', t.margem !== null && t.margem < 0);
    }
  }

  function renderizarInsights(d) {
    const lista = el('#insights');
    const rotulos = { fato: 'Fato', alerta: 'Alerta', sugestao: 'Sugestão' };
    lista.innerHTML = d.insights
      .map((i) => `<li class="insight ${escapeHtml(i.tipo)}"><span class="rotulo">${rotulos[i.tipo] || 'Análise'}</span><span>${escapeHtml(i.texto)}</span></li>`)
      .join('');
  }

  function renderizarTabelaCategorias(d) {
    const corpo = el('#tabela-categorias');
    if (!d.despesasPorCategoria.length) {
      corpo.innerHTML = `<tr><td colspan="4">${ui.htmlVazio('Nenhuma despesa no período', 'Cadastre despesas para ver a participação por categoria.')}</td></tr>`;
      return;
    }
    const total = d.despesasPorCategoria.length;
    corpo.innerHTML = d.despesasPorCategoria
      .map(
        (c, i) => `<tr>
          <td><i class="amostra" style="background:${graficos.corCategoria(i, total)}" aria-hidden="true"></i>${escapeHtml(c.nome)}</td>
          <td class="numero valor-despesa">${formatarMoeda(c.total)}</td>
          <td class="numero">${formatarPercentual(c.percentual)}</td>
          <td><div class="barra-percentual"><i style="width:${Math.min(100, c.percentual || 0)}%"></i></div></td>
        </tr>`
      )
      .join('');
  }

  function renderizarComparacao(d) {
    const painel = el('#painel-comparacao');
    const lista = el('#lista-comparacao');
    const emAlta = el('#categorias-alta');

    if (!d.comparacao) {
      painel.hidden = true;
      graficos.limpar('grafico-comparacao');
      return;
    }
    painel.hidden = false;
    const c = d.comparacao;
    el('#descricao-comparacao').textContent = `Período anterior: ${formatarData(c.periodoAnterior.inicio)} a ${formatarData(c.periodoAnterior.fim)}`;

    const areaGrafico = el('#grafico-comparacao').parentElement;
    if (c.anterior.quantidadeMovimentacoes === 0) {
      lista.innerHTML = `<li>${ui.htmlVazio('Sem base de comparação', 'Não há movimentações no período anterior.')}</li>`;
      emAlta.innerHTML = '';
      areaGrafico.hidden = true;
      graficos.limpar('grafico-comparacao');
      return;
    }
    areaGrafico.hidden = false;

    const linha = (nome, atual, anterior, variacao, inverter) => {
      let classe = '';
      if (variacao !== null && variacao !== 0) classe = (variacao > 0) !== inverter ? 'variacao-desce' : 'variacao-sobe';
      const texto = variacao === null ? '—' : `${variacao > 0 ? '+' : ''}${formatarPercentual(variacao)}`;
      return `<li><span>${nome}</span><span>${formatarMoeda(anterior)} → <strong>${formatarMoeda(atual)}</strong> <span class="${classe}">${texto}</span></span></li>`;
    };
    lista.innerHTML =
      linha('Receitas', d.totais.receitas, c.anterior.receitas, c.variacao.receitas, false) +
      linha('Despesas', d.totais.despesas, c.anterior.despesas, c.variacao.despesas, true) +
      `<li><span>Resultado</span><span>${formatarMoeda(c.anterior.resultado)} → <strong>${formatarMoeda(d.totais.resultado)}</strong></span></li>`;

    emAlta.innerHTML = d.categoriasEmAlta.length
      ? `<p class="texto-suave texto-pequeno">Categorias com gasto em alta:</p>` +
        d.categoriasEmAlta.map((cat) => `<li><span>${escapeHtml(cat.nome)}</span><span>${formatarMoeda(cat.totalAnterior)} → <strong>${formatarMoeda(cat.totalAtual)}</strong> <span class="variacao-sobe">+${formatarPercentual(cat.variacaoPercentual)}</span></span></li>`).join('')
      : '<p class="texto-suave texto-pequeno">Nenhuma categoria de despesa aumentou em relação ao período anterior.</p>';

    graficos.comparacao('grafico-comparacao', d.totais, c);
  }

  function renderizarGraficos(d) {
    el('#vazio-categorias').hidden = d.despesasPorCategoria.length > 0;
    el('#vazio-historico').hidden = d.historicoMensal.length > 0;
    graficos.categorias('grafico-categorias', d.despesasPorCategoria);
    graficos.historico('grafico-historico', d.historicoMensal);
  }

  function renderizarRecentes(d) {
    const corpo = el('#recentes');
    if (!d.recentes.length) {
      corpo.innerHTML = `<tr><td colspan="5">${ui.htmlVazio('Nenhuma movimentação neste período', 'Registre receitas e despesas na tela Movimentações.')}</td></tr>`;
      return;
    }
    corpo.innerHTML = d.recentes
      .map(
        (m) => `<tr>
          <td>${formatarData(m.data)}</td>
          <td>${escapeHtml(m.descricao)}</td>
          <td>${escapeHtml(m.categoria)}</td>
          <td>${ui.badgeTipo(m.tipo)}</td>
          <td class="numero ${m.tipo === 'receita' ? 'valor-receita' : 'valor-despesa'}">${m.tipo === 'receita' ? '+' : '-'} ${formatarMoeda(m.valor)}</td>
        </tr>`
      )
      .join('');
  }

  async function carregarDashboard() {
    const periodo = periodoSelecionado();
    if (selectPeriodo.value === 'personalizado' && (!periodo.inicio || !periodo.fim)) {
      return ui.mostrarMensagem(mensagem, 'Informe a data inicial e a final do período personalizado.');
    }
    if (periodo.inicio && periodo.fim && periodo.inicio > periodo.fim) {
      return ui.mostrarMensagem(mensagem, 'A data inicial não pode ser maior que a final.');
    }

    ui.limparMensagem(mensagem);
    el('#recentes').innerHTML = `<tr><td colspan="5">${ui.htmlCarregando()}</td></tr>`;
    try {
      const dados = await api.get('/dashboard', { query: periodo });
      ultimosDados = dados;
      renderizarIndicadores(dados);
      renderizarInsights(dados);
      renderizarTabelaCategorias(dados);
      renderizarGraficos(dados);
      renderizarComparacao(dados);
      renderizarRecentes(dados);
      sessionStorage.setItem(CHAVE_PERIODO, JSON.stringify({ opcao: selectPeriodo.value, ...periodo }));
    } catch (erro) {
      ui.mostrarMensagem(mensagem, erro.message);
      el('#recentes').innerHTML = `<tr><td colspan="5">${ui.htmlVazio('Não foi possível carregar', erro.message)}</td></tr>`;
    }
  }

  function restaurarPeriodo() {
    try {
      const salvo = JSON.parse(sessionStorage.getItem(CHAVE_PERIODO) || 'null');
      if (!salvo) return;
      selectPeriodo.value = salvo.opcao;
      if (salvo.opcao === 'personalizado') {
        inputInicio.value = salvo.inicio;
        inputFim.value = salvo.fim;
      }
    } catch (erro) {
      /* ignora preferências corrompidas */
    }
  }

  selectPeriodo.addEventListener('change', () => {
    const personalizado = selectPeriodo.value === 'personalizado';
    blocoPersonalizado.hidden = !personalizado;
    if (!personalizado) carregarDashboard();
  });
  el('#aplicar-periodo').addEventListener('click', carregarDashboard);
  inputFim.max = ui.hojeLocal();

  // Os gráficos se redesenham sozinhos (graficos.js); a tabela de categorias
  // precisa trocar as amostras de cor.
  document.addEventListener('lucrai:tema', () => {
    if (ultimosDados) renderizarTabelaCategorias(ultimosDados);
  });

  restaurarPeriodo();
  blocoPersonalizado.hidden = selectPeriodo.value !== 'personalizado';
  carregarDashboard();
})();

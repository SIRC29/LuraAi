// -----------------------------------------------------------------------------
// Movimentações: cadastro, edição, exclusão, listagem e filtros.
// -----------------------------------------------------------------------------
(function () {
  const form = document.querySelector('#form-movimentacao');
  const mensagem = document.querySelector('#mensagem');
  const corpoLista = document.querySelector('#lista');
  const resumoLista = document.querySelector('#resumo-lista');
  const tituloForm = document.querySelector('#titulo-form');
  const botaoSalvar = document.querySelector('#botao-salvar');
  const botaoCancelar = document.querySelector('#botao-cancelar');
  const { escapeHtml, formatarMoeda, formatarData } = ui;

  let categorias = [];
  let editandoId = null;

  // ------------------------------------------------------------ categorias
  async function carregarCategorias() {
    categorias = await api.get('/categorias');
    preencherSelectCategoriaDoFormulario();
    preencherSelectCategoriaDoFiltro();
  }

  // O select do formulário só mostra categorias do tipo escolhido.
  function preencherSelectCategoriaDoFormulario(valorSelecionado = '') {
    const tipo = form.tipo.value;
    const opcoes = categorias.filter((c) => c.tipo === tipo);
    form.categoria_id.innerHTML =
      '<option value="">Selecione...</option>' +
      opcoes.map((c) => `<option value="${c.id}">${escapeHtml(c.nome)}</option>`).join('');
    form.categoria_id.value = valorSelecionado;
    if (!opcoes.length) {
      form.categoria_id.innerHTML = `<option value="">Nenhuma categoria de ${tipo} — cadastre em Categorias</option>`;
    }
  }

  function preencherSelectCategoriaDoFiltro() {
    const filtro = document.querySelector('#f-categoria');
    const grupo = (tipo, titulo) => {
      const itens = categorias.filter((c) => c.tipo === tipo);
      if (!itens.length) return '';
      return `<optgroup label="${titulo}">${itens.map((c) => `<option value="${c.id}">${escapeHtml(c.nome)}</option>`).join('')}</optgroup>`;
    };
    filtro.innerHTML = '<option value="">Todas</option>' + grupo('receita', 'Receitas') + grupo('despesa', 'Despesas');
  }

  // --------------------------------------------------------------- listagem
  function filtrosAtuais() {
    return {
      tipo: document.querySelector('#f-tipo').value,
      categoria_id: document.querySelector('#f-categoria').value,
      inicio: document.querySelector('#f-inicio').value,
      fim: document.querySelector('#f-fim').value,
    };
  }

  async function carregarMovimentacoes() {
    corpoLista.innerHTML = `<tr><td colspan="6">${ui.htmlCarregando()}</td></tr>`;
    resumoLista.textContent = '';
    try {
      const lista = await api.get('/movimentacoes', { query: filtrosAtuais() });
      renderizarLista(lista);
    } catch (erro) {
      corpoLista.innerHTML = `<tr><td colspan="6">${ui.htmlVazio('Não foi possível carregar', erro.message)}</td></tr>`;
    }
  }

  function renderizarLista(lista) {
    if (!lista.length) {
      corpoLista.innerHTML = `<tr><td colspan="6">${ui.htmlVazio('Nenhuma movimentação encontrada', 'Ajuste os filtros ou cadastre uma nova movimentação acima.')}</td></tr>`;
      return;
    }
    corpoLista.innerHTML = lista
      .map(
        (m) => `<tr>
          <td>${formatarData(m.data)}</td>
          <td>${escapeHtml(m.descricao)}</td>
          <td>${escapeHtml(m.categoria)}</td>
          <td>${ui.badgeTipo(m.tipo)}</td>
          <td class="numero ${m.tipo === 'receita' ? 'valor-receita' : 'valor-despesa'}">${formatarMoeda(m.valor)}</td>
          <td class="acoes">
            <button type="button" class="botao-link botao-pequeno" data-editar="${m.id}">Editar</button>
            <button type="button" class="botao-link botao-pequeno" style="color:var(--cor-despesa)" data-excluir="${m.id}">Excluir</button>
          </td>
        </tr>`
      )
      .join('');

    const receitas = lista.filter((m) => m.tipo === 'receita').reduce((s, m) => s + m.valor, 0);
    const despesas = lista.filter((m) => m.tipo === 'despesa').reduce((s, m) => s + m.valor, 0);
    resumoLista.textContent = `${lista.length} registro(s) · Receitas ${formatarMoeda(receitas)} · Despesas ${formatarMoeda(despesas)} · Saldo ${formatarMoeda(receitas - despesas)}`;

    corpoLista.querySelectorAll('[data-editar]').forEach((botao) => botao.addEventListener('click', () => iniciarEdicao(lista.find((m) => m.id === botao.dataset.editar))));
    corpoLista.querySelectorAll('[data-excluir]').forEach((botao) => botao.addEventListener('click', () => excluir(botao.dataset.excluir)));
  }

  // ------------------------------------------------------- formulário (CRUD)
  function iniciarEdicao(movimentacao) {
    editandoId = movimentacao.id;
    form.tipo.value = movimentacao.tipo;
    preencherSelectCategoriaDoFormulario(movimentacao.categoria_id);
    form.descricao.value = movimentacao.descricao;
    form.valor.value = movimentacao.valor;
    form.data.value = movimentacao.data;
    tituloForm.textContent = 'Editar movimentação';
    botaoSalvar.textContent = 'Salvar alterações';
    botaoCancelar.hidden = false;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.descricao.focus();
  }

  function cancelarEdicao() {
    editandoId = null;
    form.reset();
    form.data.value = ui.hojeLocal();
    preencherSelectCategoriaDoFormulario();
    tituloForm.textContent = 'Nova movimentação';
    botaoSalvar.textContent = 'Salvar movimentação';
    botaoCancelar.hidden = true;
  }

  async function salvar(evento) {
    evento.preventDefault();
    ui.limparMensagem(mensagem);

    const dados = {
      tipo: form.tipo.value,
      categoria_id: form.categoria_id.value,
      descricao: form.descricao.value.trim(),
      valor: Number(form.valor.value),
      data: form.data.value,
    };

    // Validação no navegador (o backend valida de novo)
    if (!dados.categoria_id) return ui.mostrarMensagem(mensagem, 'Selecione uma categoria.');
    if (!dados.descricao) return ui.mostrarMensagem(mensagem, 'Informe uma descrição.');
    if (!(dados.valor > 0)) return ui.mostrarMensagem(mensagem, 'O valor deve ser maior que zero.');
    if (!dados.data) return ui.mostrarMensagem(mensagem, 'Informe a data.');

    const restaurar = ui.botaoCarregando(botaoSalvar, 'Salvando...');
    try {
      if (editandoId) {
        await api.put(`/movimentacoes/${editandoId}`, dados);
        ui.mostrarMensagem(mensagem, 'Movimentação atualizada.', 'sucesso');
      } else {
        await api.post('/movimentacoes', dados);
        ui.mostrarMensagem(mensagem, 'Movimentação registrada.', 'sucesso');
      }
      restaurar();
      cancelarEdicao();
      await carregarMovimentacoes();
    } catch (erro) {
      restaurar();
      ui.mostrarMensagem(mensagem, erro.detalhes ? erro.detalhes.join(' ') : erro.message);
    }
  }

  async function excluir(id) {
    if (!window.confirm('Excluir esta movimentação? Esta ação não pode ser desfeita.')) return;
    try {
      await api.del(`/movimentacoes/${id}`);
      ui.mostrarMensagem(mensagem, 'Movimentação excluída.', 'sucesso');
      if (editandoId === id) cancelarEdicao();
      await carregarMovimentacoes();
    } catch (erro) {
      ui.mostrarMensagem(mensagem, erro.message);
    }
  }

  // ---------------------------------------------------------------- eventos
  form.addEventListener('submit', salvar);
  form.tipo.addEventListener('change', () => preencherSelectCategoriaDoFormulario());
  botaoCancelar.addEventListener('click', cancelarEdicao);
  document.querySelector('#filtrar').addEventListener('click', carregarMovimentacoes);
  document.querySelector('#limpar-filtros').addEventListener('click', () => {
    ['#f-tipo', '#f-categoria', '#f-inicio', '#f-fim'].forEach((s) => (document.querySelector(s).value = ''));
    carregarMovimentacoes();
  });

  // ---------------------------------------------------------- inicialização
  form.data.value = ui.hojeLocal();
  carregarCategorias()
    .then(carregarMovimentacoes)
    .catch((erro) => {
      ui.mostrarMensagem(mensagem, erro.message);
      corpoLista.innerHTML = `<tr><td colspan="6">${ui.htmlVazio('Não foi possível carregar', erro.message)}</td></tr>`;
    });
})();

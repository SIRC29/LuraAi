// -----------------------------------------------------------------------------
// Categorias: listagem (receitas e despesas), cadastro, edição e exclusão.
// -----------------------------------------------------------------------------
(function () {
  const form = document.querySelector('#form-categoria');
  const mensagem = document.querySelector('#mensagem');
  const tituloForm = document.querySelector('#titulo-form');
  const botaoSalvar = document.querySelector('#botao-salvar');
  const botaoCancelar = document.querySelector('#botao-cancelar');
  const { escapeHtml } = ui;

  let categorias = [];
  let editandoId = null;

  async function carregar() {
    try {
      categorias = await api.get('/categorias');
      renderizarTabela('receita', document.querySelector('#lista-receitas'));
      renderizarTabela('despesa', document.querySelector('#lista-despesas'));
    } catch (erro) {
      ui.mostrarMensagem(mensagem, erro.message);
    }
  }

  function renderizarTabela(tipo, corpo) {
    const itens = categorias.filter((c) => c.tipo === tipo);
    if (!itens.length) {
      corpo.innerHTML = `<tr><td colspan="3">${ui.htmlVazio(`Nenhuma categoria de ${tipo}`, 'Cadastre uma no formulário acima.')}</td></tr>`;
      return;
    }
    corpo.innerHTML = itens
      .map((c) => {
        const emUso = c.quantidade_movimentacoes > 0;
        return `<tr>
          <td>${escapeHtml(c.nome)}</td>
          <td class="numero">${c.quantidade_movimentacoes}</td>
          <td class="acoes">
            <button type="button" class="botao-link botao-pequeno" data-editar="${c.id}">Editar</button>
            <button type="button" class="botao-link botao-pequeno" style="color:var(--cor-despesa)" data-excluir="${c.id}"
              ${emUso ? 'disabled title="Categoria em uso: mova ou exclua as movimentações antes"' : ''}>Excluir</button>
          </td>
        </tr>`;
      })
      .join('');

    corpo.querySelectorAll('[data-editar]').forEach((b) => b.addEventListener('click', () => iniciarEdicao(categorias.find((c) => c.id === b.dataset.editar))));
    corpo.querySelectorAll('[data-excluir]').forEach((b) => b.addEventListener('click', () => excluir(b.dataset.excluir)));
  }

  function iniciarEdicao(categoria) {
    editandoId = categoria.id;
    form.nome.value = categoria.nome;
    form.tipo.value = categoria.tipo;
    // O tipo de uma categoria em uso não pode mudar (regra do backend); evita o erro já na tela.
    form.tipo.disabled = categoria.quantidade_movimentacoes > 0;
    tituloForm.textContent = `Editar categoria "${categoria.nome}"`;
    botaoSalvar.textContent = 'Salvar alterações';
    botaoCancelar.hidden = false;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.nome.focus();
  }

  function cancelarEdicao() {
    editandoId = null;
    form.reset();
    form.tipo.disabled = false;
    tituloForm.textContent = 'Nova categoria';
    botaoSalvar.textContent = 'Salvar categoria';
    botaoCancelar.hidden = true;
  }

  async function salvar(evento) {
    evento.preventDefault();
    ui.limparMensagem(mensagem);
    const dados = { nome: form.nome.value.trim(), tipo: form.tipo.value };
    if (!dados.nome) return ui.mostrarMensagem(mensagem, 'Informe o nome da categoria.');

    const restaurar = ui.botaoCarregando(botaoSalvar, 'Salvando...');
    try {
      if (editandoId) {
        await api.put(`/categorias/${editandoId}`, dados);
        ui.mostrarMensagem(mensagem, 'Categoria atualizada.', 'sucesso');
      } else {
        await api.post('/categorias', dados);
        ui.mostrarMensagem(mensagem, 'Categoria criada.', 'sucesso');
      }
      restaurar();
      cancelarEdicao();
      await carregar();
    } catch (erro) {
      restaurar();
      ui.mostrarMensagem(mensagem, erro.message);
    }
  }

  async function excluir(id) {
    const categoria = categorias.find((c) => c.id === id);
    if (!window.confirm(`Excluir a categoria "${categoria ? categoria.nome : ''}"?`)) return;
    try {
      await api.del(`/categorias/${id}`);
      ui.mostrarMensagem(mensagem, 'Categoria excluída.', 'sucesso');
      if (editandoId === id) cancelarEdicao();
      await carregar();
    } catch (erro) {
      ui.mostrarMensagem(mensagem, erro.message);
    }
  }

  form.addEventListener('submit', salvar);
  botaoCancelar.addEventListener('click', cancelarEdicao);
  carregar();
})();

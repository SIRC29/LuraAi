// -----------------------------------------------------------------------------
// Assistente de IA: chat com histórico da sessão, período analisado,
// perguntas sugeridas, indicador de carregamento e mensagens de erro.
// A pergunta vai ao backend (POST /api/assistente/perguntar); o backend monta
// o contexto financeiro e fala com a IA. O navegador nunca vê a chave da IA.
// -----------------------------------------------------------------------------
(function () {
  const chat = document.querySelector('#chat');
  const form = document.querySelector('#form-chat');
  const campoPergunta = document.querySelector('#pergunta');
  const botaoEnviar = document.querySelector('#botao-enviar');
  const selectPeriodo = document.querySelector('#periodo-chat');
  const CHAVE_HISTORICO = 'lucrai_chat';
  const { escapeHtml } = ui;

  let historico = [];

  function salvarHistorico() {
    sessionStorage.setItem(CHAVE_HISTORICO, JSON.stringify(historico.slice(-40)));
  }

  function adicionarFala({ papel, texto, meta }) {
    const div = document.createElement('div');
    div.className = `fala ${papel}`;
    div.textContent = texto;
    if (meta) {
      const small = document.createElement('small');
      small.className = 'meta';
      small.textContent = meta;
      div.appendChild(small);
    }
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
  }

  function mostrarDigitando() {
    const div = document.createElement('div');
    div.className = 'fala assistente digitando';
    div.innerHTML = '<i></i><i></i><i></i>';
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
  }

  function periodoSelecionado() {
    return ui.intervaloPeriodo(selectPeriodo.value);
  }

  async function perguntar(pergunta) {
    pergunta = pergunta.trim();
    if (!pergunta) return;

    adicionarFala({ papel: 'usuario', texto: pergunta });
    historico.push({ papel: 'usuario', texto: pergunta });
    salvarHistorico();
    campoPergunta.value = '';

    const restaurar = ui.botaoCarregando(botaoEnviar, 'Analisando...');
    campoPergunta.disabled = true;
    const digitando = mostrarDigitando();

    try {
      const resposta = await api.post('/assistente/perguntar', { pergunta, ...periodoSelecionado() });
      digitando.remove();
      const meta =
        resposta.fonte === 'ia'
          ? `Período analisado: ${resposta.periodo.descricao} · resposta gerada por IA com base nos seus dados cadastrados`
          : `Período analisado: ${resposta.periodo.descricao}`;
      adicionarFala({ papel: 'assistente', texto: resposta.resposta, meta });
      historico.push({ papel: 'assistente', texto: resposta.resposta, meta });
    } catch (erro) {
      digitando.remove();
      adicionarFala({ papel: 'erro', texto: erro.message });
      historico.push({ papel: 'erro', texto: erro.message });
    } finally {
      salvarHistorico();
      restaurar();
      campoPergunta.disabled = false;
      campoPergunta.focus();
    }
  }

  function restaurarHistorico() {
    try {
      historico = JSON.parse(sessionStorage.getItem(CHAVE_HISTORICO) || '[]');
    } catch (erro) {
      historico = [];
    }
    historico.forEach(adicionarFala);
  }

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    perguntar(campoPergunta.value);
  });

  document.querySelectorAll('[data-sugestao]').forEach((chip) => {
    chip.addEventListener('click', () => perguntar(chip.dataset.sugestao));
  });

  document.querySelector('#limpar-chat').addEventListener('click', () => {
    historico = [];
    salvarHistorico();
    chat.innerHTML = '';
    adicionarFala({ papel: 'assistente', texto: document.querySelector('#chat').dataset.boasVindas });
  });

  if (sessionStorage.getItem(CHAVE_HISTORICO)) {
    restaurarHistorico();
  }
  if (!chat.children.length) {
    adicionarFala({ papel: 'assistente', texto: chat.dataset.boasVindas });
  }
  campoPergunta.focus();
})();

// -----------------------------------------------------------------------------
// Assistente flutuante: botão fixo no canto da tela que abre um mini chat com
// a IA em qualquer página interna. Usa o mesmo endpoint da tela Assistente
// (POST /api/assistente/perguntar) e a mesma conversa (sessionStorage), e
// informa ao backend em qual tela a pessoa está.
// Não é carregado em assistente.html, onde o chat completo já está na tela.
// -----------------------------------------------------------------------------
(function () {
  if (!api.obterToken()) return; // páginas públicas não têm o widget

  const CHAVE_HISTORICO = 'lucrai_chat';
  const CHAVE_ABERTO = 'lucrai_chat_aberto';
  const NOMES_TELAS = { dashboard: 'Dashboard', movimentacoes: 'Movimentações', categorias: 'Categorias' };
  const tela = NOMES_TELAS[document.body.dataset.pagina] || document.title;

  const ICONE_CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.2-4.2A8 8 0 1 1 21 12z"/><path d="M8 11h8M8 14.5h5"/></svg>';
  const ICONE_FECHAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // ----------------------------------------------------------------- HTML
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'chat-flutuante-botao';
  botao.setAttribute('aria-label', 'Abrir assistente de IA');
  botao.setAttribute('aria-expanded', 'false');
  botao.innerHTML = ICONE_CHAT;

  const painel = document.createElement('section');
  painel.className = 'chat-flutuante';
  painel.hidden = true;
  painel.setAttribute('aria-label', 'Assistente de IA');
  painel.innerHTML = `
    <header class="chat-flutuante-cabecalho">
      <div>
        <strong>Assistente LucrAI</strong>
        <small>Você está em: ${ui.escapeHtml(tela)}</small>
      </div>
      <select class="chat-flutuante-periodo" aria-label="Período analisado" title="Período analisado">
        <option value="mes">Este mês</option>
        <option value="30">Últimos 30 dias</option>
        <option value="90" selected>Últimos 3 meses</option>
        <option value="ano">Este ano</option>
        <option value="todos">Todo o histórico</option>
      </select>
      <button type="button" class="chat-flutuante-fechar" aria-label="Fechar assistente">${ICONE_FECHAR}</button>
    </header>
    <div class="chat chat-flutuante-mensagens" aria-live="polite"></div>
    <form class="chat-form chat-flutuante-form" novalidate>
      <input maxlength="1500" autocomplete="off" placeholder="Pergunte sobre esta tela ou suas finanças..." required>
      <button type="submit">Enviar</button>
    </form>
    <p class="texto-pequeno chat-flutuante-rodape"><a href="assistente.html">Abrir o assistente completo →</a></p>
  `;

  document.body.appendChild(botao);
  document.body.appendChild(painel);

  const mensagens = painel.querySelector('.chat-flutuante-mensagens');
  const form = painel.querySelector('form');
  const campo = form.querySelector('input');
  const botaoEnviar = form.querySelector('button');
  const selectPeriodo = painel.querySelector('.chat-flutuante-periodo');
  const BOAS_VINDAS = `Olá! Posso responder sobre a tela ${tela} ou sobre suas finanças cadastradas. O que você quer saber?`;

  // -------------------------------------------------------------- histórico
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
    mensagens.appendChild(div);
    mensagens.scrollTop = mensagens.scrollHeight;
    return div;
  }

  function mostrarDigitando() {
    const div = document.createElement('div');
    div.className = 'fala assistente digitando';
    div.innerHTML = '<i></i><i></i><i></i>';
    mensagens.appendChild(div);
    mensagens.scrollTop = mensagens.scrollHeight;
    return div;
  }

  function carregarHistorico() {
    try {
      historico = JSON.parse(sessionStorage.getItem(CHAVE_HISTORICO) || '[]');
    } catch (erro) {
      historico = [];
    }
    mensagens.innerHTML = '';
    if (!historico.length) adicionarFala({ papel: 'assistente', texto: BOAS_VINDAS });
    historico.forEach(adicionarFala);
  }

  // ---------------------------------------------------------------- pergunta
  async function perguntar(pergunta) {
    pergunta = pergunta.trim();
    if (!pergunta) return;

    adicionarFala({ papel: 'usuario', texto: pergunta });
    historico.push({ papel: 'usuario', texto: pergunta });
    salvarHistorico();
    campo.value = '';

    const restaurar = ui.botaoCarregando(botaoEnviar, '...');
    campo.disabled = true;
    const digitando = mostrarDigitando();

    try {
      const resposta = await api.post('/assistente/perguntar', { pergunta, tela, ...ui.intervaloPeriodo(selectPeriodo.value) });
      digitando.remove();
      const meta = `Período: ${resposta.periodo.descricao}${resposta.fonte === 'ia' ? ' · gerado por IA' : ''}`;
      adicionarFala({ papel: 'assistente', texto: resposta.resposta, meta });
      historico.push({ papel: 'assistente', texto: resposta.resposta, meta });
    } catch (erro) {
      digitando.remove();
      adicionarFala({ papel: 'erro', texto: erro.message });
      historico.push({ papel: 'erro', texto: erro.message });
    } finally {
      salvarHistorico();
      restaurar();
      campo.disabled = false;
      campo.focus();
    }
  }

  // ------------------------------------------------------------ abrir/fechar
  function abrir() {
    carregarHistorico();
    painel.hidden = false;
    botao.innerHTML = ICONE_FECHAR;
    botao.setAttribute('aria-expanded', 'true');
    botao.setAttribute('aria-label', 'Fechar assistente de IA');
    sessionStorage.setItem(CHAVE_ABERTO, '1');
    campo.focus();
  }

  function fechar() {
    painel.hidden = true;
    botao.innerHTML = ICONE_CHAT;
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-label', 'Abrir assistente de IA');
    sessionStorage.removeItem(CHAVE_ABERTO);
  }

  botao.addEventListener('click', () => (painel.hidden ? abrir() : fechar()));
  painel.querySelector('.chat-flutuante-fechar').addEventListener('click', fechar);
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && !painel.hidden) fechar();
  });
  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    perguntar(campo.value);
  });

  // Continua aberto ao trocar de página, se a pessoa deixou aberto.
  if (sessionStorage.getItem(CHAVE_ABERTO)) abrir();
})();

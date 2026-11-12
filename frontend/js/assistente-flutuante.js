// -----------------------------------------------------------------------------
// Assistente flutuante: botão fixo no canto da tela que abre um mini chat com
// a IA em qualquer página interna. Usa o chat compartilhado (chat.js): mesma
// conversa da tela Assistente (sessionStorage) e mesmo endpoint, informando
// ao backend em qual tela a pessoa está.
// Não é carregado em assistente.html, onde o chat completo já está na tela.
// -----------------------------------------------------------------------------
(function () {
  if (!api.obterToken()) return; // páginas públicas não têm o widget

  const CHAVE_ABERTO = 'lucrai_chat_aberto';
  const NOMES_TELAS = { dashboard: 'Dashboard', movimentacoes: 'Movimentações', categorias: 'Categorias' };
  const tela = NOMES_TELAS[document.body.dataset.pagina] || document.title;

  const ICONE_CHAT =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 4.9 4.9 1.9-4.9 1.9L12 16.6l-1.9-4.9-4.9-1.9 4.9-1.9z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>';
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
      <input maxlength="1500" autocomplete="off" placeholder="Pergunte sobre esta tela ou suas finanças..." required aria-label="Sua pergunta">
      <button type="submit">Enviar</button>
    </form>
    <p class="texto-pequeno chat-flutuante-rodape"><a href="assistente.html">Abrir o assistente completo</a></p>
  `;

  document.body.appendChild(botao);
  document.body.appendChild(painel);

  const form = painel.querySelector('form');
  const campo = form.querySelector('input');

  const chat = chatIA.criar({
    mensagens: painel.querySelector('.chat-flutuante-mensagens'),
    form,
    campo,
    botaoEnviar: form.querySelector('button'),
    selectPeriodo: painel.querySelector('.chat-flutuante-periodo'),
    tela,
    boasVindas: `Olá! Posso responder sobre a tela ${tela} ou sobre suas finanças cadastradas. O que você quer saber?`,
    textoCarregando: '...',
  });

  // ------------------------------------------------------------ abrir/fechar
  function abrir() {
    chat.sincronizar();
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

  // Continua aberto ao trocar de página, se a pessoa deixou aberto.
  if (sessionStorage.getItem(CHAVE_ABERTO)) abrir();
})();

// -----------------------------------------------------------------------------
// Tela Assistente: usa o chat compartilhado (chat.js) com o período escolhido,
// as perguntas sugeridas e o botão de limpar a conversa.
// -----------------------------------------------------------------------------
(function () {
  const mensagens = document.querySelector('#chat');
  const campo = document.querySelector('#pergunta');

  const chat = chatIA.criar({
    mensagens,
    form: document.querySelector('#form-chat'),
    campo,
    botaoEnviar: document.querySelector('#botao-enviar'),
    selectPeriodo: document.querySelector('#periodo-chat'),
    boasVindas: mensagens.dataset.boasVindas,
    textoCarregando: 'Analisando...',
  });

  document.querySelectorAll('[data-sugestao]').forEach((chip) => {
    chip.addEventListener('click', () => chat.perguntar(chip.dataset.sugestao));
  });

  document.querySelector('#limpar-chat').addEventListener('click', () => {
    chat.limpar();
    campo.focus();
  });

  campo.focus({ preventScroll: true });
})();

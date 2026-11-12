// -----------------------------------------------------------------------------
// Chat com o assistente de IA — lógica compartilhada pela tela Assistente
// (assistente.js) e pelo assistente flutuante (assistente-flutuante.js).
//
// Responsabilidades:
//   - manter a conversa na sessão do navegador (sessionStorage), a mesma nas
//     duas interfaces;
//   - enviar a pergunta ao backend (POST /api/assistente/perguntar) junto com
//     o período, a tela atual e as últimas falas (para perguntas de continuação);
//   - mostrar "digitando", a resposta formatada e, em caso de falha, um balão
//     de erro com o botão "Tentar novamente" — o pedido não se perde.
// O navegador nunca vê a chave da IA: isso fica no servidor.
// -----------------------------------------------------------------------------
const chatIA = (function () {
  const CHAVE_HISTORICO = 'lucrai_chat';
  const MAXIMO_FALAS_SALVAS = 40;
  const FALAS_ENVIADAS_A_IA = 6;
  // Falhas em que repetir o pedido costuma resolver (servidor ocupado, limite
  // momentâneo, tempo esgotado, queda de conexão).
  const STATUS_REPETIVEIS = new Set([0, 408, 429, 500, 502, 503, 504]);

  const ICONE_REPETIR =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/></svg>';

  function carregarHistorico() {
    try {
      const salvo = JSON.parse(sessionStorage.getItem(CHAVE_HISTORICO) || '[]');
      return Array.isArray(salvo) ? salvo : [];
    } catch (erro) {
      return [];
    }
  }

  function salvarHistorico(historico) {
    try {
      sessionStorage.setItem(CHAVE_HISTORICO, JSON.stringify(historico.slice(-MAXIMO_FALAS_SALVAS)));
    } catch (erro) {
      /* sem sessionStorage (modo privado restrito): a conversa só não persiste */
    }
  }

  // Texto da IA → HTML seguro. Reconhece só o básico que o modelo costuma usar
  // mesmo quando pedimos texto simples: parágrafos, listas com "-" ou "•",
  // listas numeradas e **negrito**. Tudo passa por escapeHtml antes.
  function formatarResposta(texto) {
    const { escapeHtml } = ui;
    const blocos = String(texto || '')
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/);

    const linhaEhItem = (linha) => /^\s*(?:[-•*]|\d+[.)])\s+/.test(linha);
    const negrito = (html) => html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    return blocos
      .map((bloco) => {
        const linhas = bloco.split('\n').filter((l) => l.trim());
        if (!linhas.length) return '';
        if (linhas.every(linhaEhItem)) {
          const numerada = /^\s*\d+[.)]/.test(linhas[0]);
          const itens = linhas.map((l) => `<li>${negrito(escapeHtml(l.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, '')))}</li>`).join('');
          return numerada ? `<ol>${itens}</ol>` : `<ul>${itens}</ul>`;
        }
        // Linhas soltas dentro de um parágrafo (quebras simples) viram <br>.
        return `<p>${linhas.map((l) => negrito(escapeHtml(l.trim()))).join('<br>')}</p>`;
      })
      .join('');
  }

  function criar({ mensagens, form, campo, botaoEnviar, selectPeriodo, tela = null, boasVindas, textoCarregando = 'Analisando...' }) {
    let historico = carregarHistorico();
    let ocupado = false;

    function rolarParaFim() {
      mensagens.scrollTop = mensagens.scrollHeight;
    }

    function criarBalao(fala) {
      const div = document.createElement('div');
      div.className = `fala ${fala.papel}`;

      if (fala.papel === 'assistente') {
        div.innerHTML = formatarResposta(fala.texto);
      } else {
        const p = document.createElement('p');
        p.textContent = fala.texto;
        div.appendChild(p);
      }

      if (fala.meta) {
        const small = document.createElement('small');
        small.className = 'meta';
        small.textContent = fala.meta;
        div.appendChild(small);
      }

      if (fala.papel === 'erro' && fala.pergunta) {
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.className = 'fala-repetir';
        botao.innerHTML = `${ICONE_REPETIR}<span>Tentar novamente</span>`;
        botao.addEventListener('click', () => {
          div.remove();
          historico = historico.filter((item) => item !== fala);
          salvarHistorico(historico);
          perguntar(fala.pergunta, { repetindo: true });
        });
        div.appendChild(botao);
      }
      return div;
    }

    function adicionarFala(fala, { salvar = true } = {}) {
      mensagens.appendChild(criarBalao(fala));
      if (salvar) {
        historico.push(fala);
        salvarHistorico(historico);
      }
      rolarParaFim();
    }

    function mostrarDigitando() {
      const div = document.createElement('div');
      div.className = 'fala assistente digitando';
      div.setAttribute('aria-label', 'O assistente está escrevendo');
      div.innerHTML = '<i></i><i></i><i></i>';
      mensagens.appendChild(div);
      rolarParaFim();
      return div;
    }

    function renderizar() {
      mensagens.innerHTML = '';
      const conversa = historico.filter((fala) => fala && fala.papel && fala.texto);
      if (!conversa.length) {
        adicionarFala({ papel: 'assistente', texto: boasVindas }, { salvar: false });
        return;
      }
      conversa.forEach((fala) => mensagens.appendChild(criarBalao(fala)));
      rolarParaFim();
    }

    // Só perguntas e respostas (sem erros) seguem para a IA como contexto.
    function historicoParaIa() {
      return historico
        .filter((fala) => fala.papel === 'usuario' || fala.papel === 'assistente')
        .slice(-FALAS_ENVIADAS_A_IA)
        .map((fala) => ({ papel: fala.papel, texto: String(fala.texto).slice(0, 1500) }));
    }

    function mensagemDeErro(erro) {
      if (erro && erro.status === 429) return 'Muitas perguntas em pouco tempo. Aguarde um minuto e tente novamente.';
      return (erro && erro.message) || 'Não foi possível obter a resposta agora.';
    }

    async function perguntar(pergunta, { repetindo = false } = {}) {
      pergunta = String(pergunta || '').trim();
      if (!pergunta || ocupado) return;
      ocupado = true;

      const contexto = historicoParaIa();
      if (!repetindo) adicionarFala({ papel: 'usuario', texto: pergunta });
      if (campo) campo.value = '';

      const restaurar = ui.botaoCarregando(botaoEnviar, textoCarregando);
      if (campo) campo.disabled = true;
      const digitando = mostrarDigitando();

      try {
        const corpo = { pergunta, historico: repetindo ? contexto : contexto.slice(0, -1) };
        if (tela) corpo.tela = tela;
        if (selectPeriodo) Object.assign(corpo, ui.intervaloPeriodo(selectPeriodo.value));

        const resposta = await api.post('/assistente/perguntar', corpo);
        digitando.remove();
        const meta =
          resposta.fonte === 'ia'
            ? `Período analisado: ${resposta.periodo.descricao} · gerado por IA com base nos seus dados`
            : `Período analisado: ${resposta.periodo.descricao}`;
        adicionarFala({ papel: 'assistente', texto: resposta.resposta, meta });
      } catch (erro) {
        digitando.remove();
        const repetivel = !erro || erro.status === undefined || STATUS_REPETIVEIS.has(erro.status);
        adicionarFala({ papel: 'erro', texto: mensagemDeErro(erro), pergunta: repetivel ? pergunta : null });
      } finally {
        ocupado = false;
        restaurar();
        if (campo) {
          campo.disabled = false;
          campo.focus();
        }
      }
    }

    function limpar() {
      historico = [];
      salvarHistorico(historico);
      renderizar();
    }

    // Outra aba/interface pode ter mudado a conversa: recarrega do armazenamento.
    function sincronizar() {
      historico = carregarHistorico();
      renderizar();
    }

    if (form) {
      form.addEventListener('submit', (evento) => {
        evento.preventDefault();
        perguntar(campo.value);
      });
    }

    renderizar();
    return { perguntar, limpar, renderizar, sincronizar };
  }

  return { criar, formatarResposta, CHAVE_HISTORICO };
})();

// -----------------------------------------------------------------------------
// Utilitários de interface: formatação, mensagens, períodos e segurança (XSS).
// -----------------------------------------------------------------------------
const ui = (function () {
  const formatadorMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  function formatarMoeda(valor) {
    return formatadorMoeda.format(Number(valor) || 0);
  }

  function formatarPercentual(valor, casas = 1) {
    if (valor === null || valor === undefined || Number.isNaN(Number(valor))) return '—';
    return `${Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;
  }

  // 'AAAA-MM-DD' → 'DD/MM/AAAA' (sem criar Date, para não deslocar o dia por fuso)
  function formatarData(iso) {
    if (!iso) return '';
    const [ano, mes, dia] = String(iso).slice(0, 10).split('-');
    return `${dia}/${mes}/${ano}`;
  }

  // 'AAAA-MM' → 'out/2026'
  function formatarMes(anoMes) {
    const [ano, mes] = anoMes.split('-');
    const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    return `${nomes[Number(mes) - 1]}/${ano}`;
  }

  // Todo texto vindo da API ou do usuário passa por aqui antes de virar HTML.
  function escapeHtml(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function mostrarMensagem(elemento, texto, tipo = 'erro') {
    const alvo = typeof elemento === 'string' ? document.querySelector(elemento) : elemento;
    if (!alvo) return;
    // Cancela o sumiço automático de uma mensagem anterior para ele não apagar esta.
    clearTimeout(alvo._temporizador);
    alvo.textContent = texto || '';
    alvo.className = `mensagem ${texto ? tipo : ''}`.trim();
    if (texto && tipo === 'sucesso') {
      alvo._temporizador = setTimeout(() => limparMensagem(alvo), 4000);
    }
  }

  function limparMensagem(elemento) {
    const alvo = typeof elemento === 'string' ? document.querySelector(elemento) : elemento;
    if (alvo) {
      alvo.textContent = '';
      alvo.className = 'mensagem';
    }
  }

  // Data de hoje no fuso do navegador (toISOString usaria UTC e erraria perto da meia-noite).
  function hojeLocal() {
    const agora = new Date();
    return paraIso(agora);
  }

  function paraIso(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  // Converte a opção do filtro de período em { inicio, fim }.
  // 'todos' devolve vazio (a API entende como todo o histórico).
  function intervaloPeriodo(opcao) {
    const hoje = new Date();
    const fim = paraIso(hoje);
    const inicio = new Date(hoje);

    switch (opcao) {
      case 'mes':
        inicio.setDate(1);
        return { inicio: paraIso(inicio), fim };
      case '30':
        inicio.setDate(inicio.getDate() - 29);
        return { inicio: paraIso(inicio), fim };
      case '90':
        inicio.setDate(inicio.getDate() - 89);
        return { inicio: paraIso(inicio), fim };
      case 'ano':
        return { inicio: `${hoje.getFullYear()}-01-01`, fim };
      default:
        return { inicio: '', fim: '' };
    }
  }

  // Deixa o botão em estado de carregamento e devolve a função que restaura.
  function botaoCarregando(botao, textoCarregando = 'Aguarde...') {
    if (!botao) return () => {};
    const textoOriginal = botao.textContent;
    botao.disabled = true;
    botao.textContent = textoCarregando;
    return () => {
      botao.disabled = false;
      botao.textContent = textoOriginal;
    };
  }

  function htmlVazio(titulo, texto) {
    return `<div class="vazio"><strong>${escapeHtml(titulo)}</strong>${escapeHtml(texto)}</div>`;
  }

  function htmlCarregando(texto = 'Carregando...') {
    return `<div class="vazio"><span class="carregando"><span class="spinner"></span>${escapeHtml(texto)}</span></div>`;
  }

  function badgeTipo(tipo) {
    return `<span class="badge ${tipo === 'receita' ? 'receita' : 'despesa'}">${tipo === 'receita' ? 'Receita' : 'Despesa'}</span>`;
  }

  return {
    formatarMoeda,
    formatarPercentual,
    formatarData,
    formatarMes,
    escapeHtml,
    mostrarMensagem,
    limparMensagem,
    hojeLocal,
    intervaloPeriodo,
    botaoCarregando,
    htmlVazio,
    htmlCarregando,
    badgeTipo,
  };
})();

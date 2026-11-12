// -----------------------------------------------------------------------------
// Cliente da API (Fetch). Centraliza URL, token JWT, tratamento de erros e
// o formato padrão das respostas ({ success, data, message } / { error }).
// Uso: await api.get('/dashboard', { query: { inicio, fim } })
//      await api.post('/movimentacoes', { tipo: 'despesa', ... })
// -----------------------------------------------------------------------------
const api = (function () {
  const { API_URL, CHAVE_TOKEN, CHAVE_USUARIO } = window.LUCRAI_CONFIG;

  function obterToken() {
    return localStorage.getItem(CHAVE_TOKEN);
  }

  function salvarSessao(token, usuario) {
    localStorage.setItem(CHAVE_TOKEN, token);
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
  }

  function limparSessao() {
    localStorage.removeItem(CHAVE_TOKEN);
    localStorage.removeItem(CHAVE_USUARIO);
  }

  function usuarioLogado() {
    try {
      return JSON.parse(localStorage.getItem(CHAVE_USUARIO) || 'null');
    } catch (erro) {
      return null;
    }
  }

  // Monta a URL com os parâmetros de consulta, ignorando valores vazios.
  function montarUrl(caminho, query) {
    const url = new URL(API_URL + caminho);
    Object.entries(query || {}).forEach(([chave, valor]) => {
      if (valor !== undefined && valor !== null && valor !== '') url.searchParams.set(chave, valor);
    });
    return url.toString();
  }

  async function requisitar(caminho, { method = 'GET', body, query } = {}) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = obterToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    let resposta;
    try {
      resposta = await fetch(montarUrl(caminho, query), {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (erro) {
      const falha = new Error('Não foi possível conectar à API. Verifique sua conexão e tente novamente.');
      falha.status = 0;
      throw falha;
    }

    // Resposta sem JSON: normalmente o proxy/servidor interrompeu a requisição
    // (tempo limite da função, 502/504). Explica isso em vez de "inválida".
    const corpo = await resposta.json().catch(() => ({
      success: false,
      error: {
        message:
          resposta.status === 504 || resposta.status === 502 || resposta.status === 503
            ? 'O servidor demorou demais para responder. Tente novamente em instantes.'
            : 'Resposta inválida do servidor.',
      },
    }));

    // Sessão expirada ou token inválido numa rota privada: volta para o login.
    if (resposta.status === 401 && token && !caminho.startsWith('/auth/login')) {
      limparSessao();
      window.location.href = 'login.html?motivo=sessao';
      return new Promise(() => {}); // interrompe a execução enquanto a página troca
    }

    if (!resposta.ok || !corpo.success) {
      const erro = new Error((corpo.error && corpo.error.message) || 'Ocorreu um erro inesperado.');
      erro.status = resposta.status;
      erro.detalhes = corpo.error && corpo.error.detalhes;
      throw erro;
    }

    return corpo.data;
  }

  return {
    get: (caminho, opcoes) => requisitar(caminho, { ...opcoes, method: 'GET' }),
    post: (caminho, body, opcoes) => requisitar(caminho, { ...opcoes, method: 'POST', body }),
    put: (caminho, body, opcoes) => requisitar(caminho, { ...opcoes, method: 'PUT', body }),
    del: (caminho, opcoes) => requisitar(caminho, { ...opcoes, method: 'DELETE' }),
    obterToken,
    salvarSessao,
    limparSessao,
    usuarioLogado,
  };
})();

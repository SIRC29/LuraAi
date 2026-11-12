// -----------------------------------------------------------------------------
// Autenticação no navegador: login, cadastro, logout, proteção das páginas
// internas e cabeçalho (nome do usuário + link ativo).
// O token JWT fica no localStorage e é enviado pelo api.js em cada requisição.
// -----------------------------------------------------------------------------
(function () {
  // Páginas privadas têm <body data-privada="true">: sem token, volta ao login.
  function exigirLogin() {
    if (!api.obterToken()) {
      window.location.replace('login.html');
      return false;
    }
    return true;
  }

  // Login e cadastro: quem já está logado vai direto ao dashboard.
  function redirecionarSeLogado() {
    if (api.obterToken()) window.location.replace('index.html');
  }

  function sair() {
    api.limparSessao();
    window.location.href = 'login.html';
  }

  function montarCabecalho() {
    const cabecalho = document.querySelector('[data-cabecalho]');
    if (!cabecalho) return;

    const usuario = api.usuarioLogado();
    const nome = cabecalho.querySelector('[data-usuario-nome]');
    const inicial = cabecalho.querySelector('[data-usuario-inicial]');
    const mostrarNome = (texto) => {
      if (nome) nome.textContent = texto;
      if (inicial) inicial.textContent = String(texto || 'U').trim().charAt(0) || 'U';
    };
    mostrarNome(usuario && usuario.nome ? usuario.nome : 'Usuário');

    const paginaAtual = document.body.dataset.pagina;
    cabecalho.querySelectorAll('a[data-pagina]').forEach((link) => {
      const ativo = link.dataset.pagina === paginaAtual;
      link.classList.toggle('ativo', ativo);
      if (ativo) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    cabecalho.querySelectorAll('[data-sair]').forEach((botao) => botao.addEventListener('click', sair));

    // Confirma que o token ainda vale (se não valer, api.js redireciona ao login).
    api
      .get('/auth/me')
      .then((dados) => {
        if (dados && dados.usuario) {
          api.salvarSessao(api.obterToken(), dados.usuario);
          mostrarNome(dados.usuario.nome);
        }
      })
      .catch(() => {});
  }

  function configurarLogin() {
    const form = document.querySelector('#form-login');
    if (!form) return;
    redirecionarSeLogado();

    const mensagem = document.querySelector('#mensagem');
    const parametros = new URLSearchParams(window.location.search);
    if (parametros.get('motivo') === 'sessao') ui.mostrarMensagem(mensagem, 'Sua sessão expirou. Entre novamente.', 'info');
    if (parametros.get('cadastro') === 'ok') ui.mostrarMensagem(mensagem, 'Cadastro realizado! Entre com seu e-mail e senha.', 'sucesso');

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      ui.limparMensagem(mensagem);
      const email = form.email.value.trim();
      const senha = form.senha.value;
      if (!email || !senha) return ui.mostrarMensagem(mensagem, 'Informe e-mail e senha.');

      const restaurar = ui.botaoCarregando(form.querySelector('button[type="submit"]'), 'Entrando...');
      try {
        const sessao = await api.post('/auth/login', { email, senha });
        api.salvarSessao(sessao.token, sessao.usuario);
        window.location.href = 'index.html';
      } catch (erro) {
        ui.mostrarMensagem(mensagem, erro.message);
        restaurar();
      }
    });
  }

  function configurarCadastro() {
    const form = document.querySelector('#form-cadastro');
    if (!form) return;
    redirecionarSeLogado();
    const mensagem = document.querySelector('#mensagem');

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      ui.limparMensagem(mensagem);
      const nome = form.nome.value.trim();
      const email = form.email.value.trim();
      const senha = form.senha.value;
      const confirmar = form.confirmar.value;

      if (nome.length < 2) return ui.mostrarMensagem(mensagem, 'Informe seu nome (pelo menos 2 caracteres).');
      if (senha.length < 8) return ui.mostrarMensagem(mensagem, 'A senha deve ter pelo menos 8 caracteres.');
      if (senha !== confirmar) return ui.mostrarMensagem(mensagem, 'As senhas não coincidem.');

      const restaurar = ui.botaoCarregando(form.querySelector('button[type="submit"]'), 'Cadastrando...');
      try {
        await api.post('/auth/register', { nome, email, senha });
        window.location.href = 'login.html?cadastro=ok';
      } catch (erro) {
        ui.mostrarMensagem(mensagem, erro.detalhes ? erro.detalhes.join(' ') : erro.message);
        restaurar();
      }
    });
  }

  // Botão "olhinho": alterna o campo de senha entre oculto e visível.
  const ICONE_OLHO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const ICONE_OLHO_FECHADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7c2 0 3.7.6 5.2 1.5M22 12s-3.5 7-10 7c-2 0-3.7-.6-5.2-1.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';

  function configurarMostrarSenha() {
    document.querySelectorAll('[data-alternar-senha]').forEach((botao) => {
      const campo = document.getElementById(botao.dataset.alternarSenha);
      if (!campo) return;
      botao.innerHTML = ICONE_OLHO;
      botao.addEventListener('click', () => {
        const mostrar = campo.type === 'password';
        campo.type = mostrar ? 'text' : 'password';
        botao.innerHTML = mostrar ? ICONE_OLHO_FECHADO : ICONE_OLHO;
        botao.setAttribute('aria-pressed', String(mostrar));
        botao.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
        botao.title = mostrar ? 'Ocultar senha' : 'Mostrar senha';
        campo.focus();
      });
    });
  }

  // Executa conforme a página
  if (document.body.dataset.privada === 'true') {
    if (exigirLogin()) montarCabecalho();
  }
  configurarLogin();
  configurarCadastro();
  configurarMostrarSenha();

  window.auth = { exigirLogin, sair };
})();

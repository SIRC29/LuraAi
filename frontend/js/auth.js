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
    if (nome) nome.textContent = usuario && usuario.nome ? usuario.nome : 'Usuário';

    const paginaAtual = document.body.dataset.pagina;
    cabecalho.querySelectorAll('.nav a').forEach((link) => {
      link.classList.toggle('ativo', link.dataset.pagina === paginaAtual);
    });

    cabecalho.querySelectorAll('[data-sair]').forEach((botao) => botao.addEventListener('click', sair));

    // Confirma que o token ainda vale (se não valer, api.js redireciona ao login).
    api
      .get('/auth/me')
      .then((dados) => {
        if (dados && dados.usuario) {
          api.salvarSessao(api.obterToken(), dados.usuario);
          if (nome) nome.textContent = dados.usuario.nome;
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

  // Executa conforme a página
  if (document.body.dataset.privada === 'true') {
    if (exigirLogin()) montarCabecalho();
  }
  configurarLogin();
  configurarCadastro();

  window.auth = { exigirLogin, sair };
})();

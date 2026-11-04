// -----------------------------------------------------------------------------
// Configuração do frontend — único lugar com o endereço da API.
// Nenhuma chave ou segredo fica aqui: o navegador só conhece a URL da API.
// -----------------------------------------------------------------------------
(function () {
  const BACKEND_LOCAL = 'http://localhost:3000';

  // Quando a página é aberta pelo próprio backend (http://localhost:3000/login.html)
  // a API está na mesma origem. Quando é servida por outro servidor estático
  // (Live Server do VS Code na 5500, http-server na 8080...) ou aberta direto
  // do disco (file://), aponta para o backend local.
  const PORTAS_DE_SERVIDOR_ESTATICO = ['5500', '5501', '8080', '8000'];
  const abertaComoArquivo = window.location.protocol === 'file:';
  const servidorEstatico = PORTAS_DE_SERVIDOR_ESTATICO.includes(window.location.port);

  window.LUCRAI_CONFIG = {
    API_URL: abertaComoArquivo || servidorEstatico ? `${BACKEND_LOCAL}/api` : `${window.location.origin}/api`,
    CHAVE_TOKEN: 'lucrai_token',
    CHAVE_USUARIO: 'lucrai_usuario',
  };
})();

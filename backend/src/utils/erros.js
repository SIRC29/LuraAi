// -----------------------------------------------------------------------------
// ErroApp: erro "esperado" da aplicação, com status HTTP e mensagem amigável.
// Os services lançam ErroApp; o errorHandler transforma em resposta JSON.
// Erros que NÃO são ErroApp (bug, banco fora do ar...) viram 500 genérico.
// -----------------------------------------------------------------------------
class ErroApp extends Error {
  constructor(mensagem, status = 400, detalhes = undefined) {
    super(mensagem);
    this.name = 'ErroApp';
    this.status = status;
    this.detalhes = detalhes;
  }
}

module.exports = { ErroApp };

// -----------------------------------------------------------------------------
// Limitação de requisições nos endpoints sensíveis.
//   - autenticação: dificulta tentativas de adivinhar senhas;
//   - assistente: protege a cota (e o custo) da API de IA.
// Desligado em NODE_ENV=test para os testes automatizados não esbarrarem no limite.
// -----------------------------------------------------------------------------
const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

function criarLimitador({ janelaMs, limite, mensagem }) {
  return rateLimit({
    windowMs: janelaMs,
    limit: limite,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    message: { success: false, error: { message: mensagem } },
  });
}

const limitadorAutenticacao = criarLimitador({
  janelaMs: 15 * 60 * 1000,
  limite: 30,
  mensagem: 'Muitas tentativas de acesso. Aguarde 15 minutos e tente novamente.',
});

const limitadorAssistente = criarLimitador({
  janelaMs: 60 * 1000,
  limite: 10,
  mensagem: 'Muitas perguntas em pouco tempo. Aguarde um minuto e tente novamente.',
});

module.exports = { limitadorAutenticacao, limitadorAssistente };

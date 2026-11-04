// -----------------------------------------------------------------------------
// Cliente da API de IA (padrão Chat Completions, compatível com OpenAI,
// Gemini via endpoint OpenAI, Groq, OpenRouter, etc.).
// A chave fica somente aqui, no servidor. O navegador nunca a recebe.
// -----------------------------------------------------------------------------
const { env } = require('../config/env');
const { ErroApp } = require('../utils/erros');

function estaConfigurada() {
  return Boolean(env.AI_API_KEY && env.AI_MODEL);
}

// mensagens: [{ role: 'system' | 'user' | 'assistant', content: '...' }]
async function conversar(mensagens, { temperatura = 0.2 } = {}) {
  if (!estaConfigurada()) {
    throw new ErroApp('Assistente indisponível: a API de IA não está configurada no servidor (AI_API_KEY e AI_MODEL).', 503);
  }

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), env.AI_TIMEOUT_MS);

  let resposta;
  try {
    resposta = await fetch(`${env.AI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.AI_API_KEY}`,
      },
      body: JSON.stringify({ model: env.AI_MODEL, temperature: temperatura, messages: mensagens }),
      signal: controlador.signal,
    });
  } catch (erro) {
    const demorou = erro.name === 'AbortError';
    console.error('Falha ao chamar a API de IA:', erro.message);
    throw new ErroApp(
      demorou
        ? 'A IA demorou demais para responder. Tente novamente em instantes.'
        : 'Não foi possível conectar ao serviço de IA. Tente novamente mais tarde.',
      503
    );
  } finally {
    clearTimeout(temporizador);
  }

  if (!resposta.ok) {
    const detalhe = await resposta.text().catch(() => '');
    console.error(`API de IA respondeu ${resposta.status}:`, detalhe.slice(0, 500));
    if (resposta.status === 401 || resposta.status === 403) {
      throw new ErroApp('Assistente indisponível: a chave da API de IA foi recusada pelo provedor.', 503);
    }
    if (resposta.status === 429) {
      throw new ErroApp('O serviço de IA atingiu o limite de uso. Aguarde um pouco e tente novamente.', 503);
    }
    throw new ErroApp('O serviço de IA não respondeu corretamente. Tente novamente mais tarde.', 502);
  }

  const dados = await resposta.json().catch(() => null);
  const texto = dados?.choices?.[0]?.message?.content?.trim();
  if (!texto) {
    throw new ErroApp('A IA devolveu uma resposta vazia. Tente reformular a pergunta.', 502);
  }

  return { texto, modelo: dados.model || env.AI_MODEL };
}

module.exports = { conversar, estaConfigurada };

// -----------------------------------------------------------------------------
// Cliente da API de IA (padrão Chat Completions, compatível com OpenAI,
// Gemini via endpoint OpenAI, Groq, OpenRouter, etc.).
// A chave fica somente aqui, no servidor. O navegador nunca a recebe.
//
// Resiliência: os provedores (principalmente os planos gratuitos) falham de
// forma intermitente — limite de uso (429), sobrecarga (503), resposta vazia,
// lentidão. Por isso cada pergunta:
//   1. tenta o modelo principal até AI_MAX_TENTATIVAS vezes, com espera
//      crescente entre as tentativas (respeitando o cabeçalho Retry-After);
//   2. se o modelo principal continuar falhando, tenta os modelos reserva
//      (AI_MODEL_FALLBACK, separados por vírgula);
//   3. tudo dentro de um orçamento total de tempo (AI_BUDGET_MS), para a
//      requisição nunca estourar o limite da função serverless.
// Só depois de esgotar tudo isso o usuário vê uma mensagem de erro.
// -----------------------------------------------------------------------------
const { env } = require('../config/env');
const { ErroApp } = require('../utils/erros');

function estaConfigurada() {
  return Boolean(env.AI_API_KEY && env.AI_MODEL);
}

// Modelo principal + reservas, sem repetidos e sem vazios.
function modelosDisponiveis() {
  return [...new Set([env.AI_MODEL, ...(env.AI_MODEL_FALLBACK || [])].map((m) => String(m || '').trim()).filter(Boolean))];
}

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

// Falha de uma única chamada ao provedor, já classificada:
//   repetir      → vale tentar de novo o mesmo modelo (erro transitório)
//   trocarModelo → vale tentar o próximo modelo da lista
//   statusApp/mensagem → o que o usuário recebe se nada mais der certo
class FalhaProvedor extends Error {
  constructor({ motivo, status = null, detalhe = '', repetir, trocarModelo, statusApp, mensagem, retryAfterMs = null }) {
    super(detalhe || motivo);
    this.name = 'FalhaProvedor';
    this.motivo = motivo;
    this.status = status;
    this.repetir = repetir;
    this.trocarModelo = trocarModelo;
    this.statusApp = statusApp;
    this.mensagem = mensagem;
    this.retryAfterMs = retryAfterMs;
  }

  paraErroApp() {
    return new ErroApp(this.mensagem, this.statusApp);
  }
}

// Interpreta um status HTTP de erro do provedor.
function classificarStatus(status, retryAfterMs) {
  if (status === 401 || status === 403) {
    return new FalhaProvedor({
      motivo: 'chave-recusada',
      status,
      repetir: false,
      trocarModelo: false,
      statusApp: 503,
      mensagem: 'Assistente indisponível: a chave da API de IA foi recusada pelo provedor.',
    });
  }
  if (status === 404) {
    return new FalhaProvedor({
      motivo: 'modelo-nao-encontrado',
      status,
      repetir: false,
      trocarModelo: true,
      statusApp: 503,
      mensagem: 'Assistente indisponível: o modelo de IA configurado não foi encontrado no provedor (confira AI_MODEL).',
    });
  }
  if (status === 429 || status === 408) {
    return new FalhaProvedor({
      motivo: 'limite',
      status,
      repetir: true,
      trocarModelo: true,
      statusApp: 503,
      mensagem: 'O serviço de IA está no limite de uso neste momento. Aguarde alguns segundos e tente novamente.',
      retryAfterMs,
    });
  }
  if (status >= 500) {
    return new FalhaProvedor({
      motivo: 'provedor-instavel',
      status,
      repetir: true,
      trocarModelo: true,
      statusApp: 502,
      mensagem: 'O serviço de IA não respondeu corretamente. Tente novamente em instantes.',
      retryAfterMs,
    });
  }
  // 400 e outros 4xx: pedido rejeitado (parâmetro não aceito, modelo sem suporte...).
  // Não adianta repetir o mesmo pedido, mas outro modelo pode aceitar.
  return new FalhaProvedor({
    motivo: 'pedido-rejeitado',
    status,
    repetir: false,
    trocarModelo: true,
    statusApp: 502,
    mensagem: 'O serviço de IA recusou a solicitação. Tente reformular a pergunta ou tente novamente mais tarde.',
  });
}

// Lê "Retry-After" (segundos ou data HTTP) e devolve milissegundos, ou null.
function lerRetryAfter(resposta) {
  const bruto = resposta && resposta.headers && typeof resposta.headers.get === 'function' ? resposta.headers.get('retry-after') : null;
  if (!bruto) return null;
  const segundos = Number(bruto);
  if (Number.isFinite(segundos)) return Math.max(0, segundos * 1000);
  const data = Date.parse(bruto);
  return Number.isNaN(data) ? null : Math.max(0, data - Date.now());
}

// Extrai o texto da resposta no formato Chat Completions.
// Alguns provedores devolvem `content` como lista de partes; outros devolvem
// vazio quando o modelo "desistiu" (filtro, recitação...).
function extrairTexto(dados) {
  const escolha = dados && Array.isArray(dados.choices) ? dados.choices[0] : null;
  const conteudo = escolha && escolha.message ? escolha.message.content : null;
  if (typeof conteudo === 'string') return conteudo.trim();
  if (Array.isArray(conteudo)) {
    return conteudo
      .map((parte) => (typeof parte === 'string' ? parte : parte && typeof parte.text === 'string' ? parte.text : ''))
      .join('')
      .trim();
  }
  return '';
}

function ehGemini() {
  return /generativelanguage\.googleapis\.com/i.test(env.AI_BASE_URL);
}

// Parâmetros opcionais do pedido. Modelos "pensantes" (Gemini 2.5+/3) gastam
// dezenas de segundos raciocinando antes de responder; com reasoning_effort
// baixo a resposta volta em poucos segundos e sem perder qualidade para o
// tipo de pergunta do LucrAI. Se o provedor recusar o parâmetro (400), a
// chamada é repetida sem ele.
function parametrosExtras() {
  const extras = {};
  const esforco = (env.AI_REASONING_EFFORT || (ehGemini() ? 'low' : '')).toLowerCase();
  if (esforco && esforco !== 'off') extras.reasoning_effort = esforco;
  if (env.AI_MAX_TOKENS > 0) extras.max_tokens = env.AI_MAX_TOKENS;
  return extras;
}

// Uma única chamada ao provedor, com um modelo e um tempo limite.
async function chamar(modelo, mensagens, { temperatura, timeoutMs, extras = {} }) {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), timeoutMs);

  let resposta;
  try {
    resposta = await fetch(`${env.AI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: modelo,
        temperature: temperatura,
        messages: mensagens,
        ...extras,
      }),
      signal: controlador.signal,
    });
  } catch (erro) {
    const demorou = erro && erro.name === 'AbortError';
    throw new FalhaProvedor({
      motivo: demorou ? 'timeout' : 'rede',
      detalhe: erro && erro.message,
      repetir: true,
      trocarModelo: true,
      statusApp: 503,
      mensagem: demorou
        ? 'A IA demorou demais para responder. Tente novamente em instantes.'
        : 'Não foi possível conectar ao serviço de IA. Tente novamente mais tarde.',
    });
  } finally {
    clearTimeout(temporizador);
  }

  if (!resposta.ok) {
    const detalhe = await resposta.text().catch(() => '');
    const falha = classificarStatus(resposta.status, lerRetryAfter(resposta));
    falha.message = detalhe.slice(0, 500);
    // Cota DIÁRIA esgotada (plano gratuito): esperar alguns segundos não
    // resolve; só outro modelo (AI_MODEL_FALLBACK) ou o dia seguinte.
    if (resposta.status === 429 && /per day|daily|per_day|PerDay/i.test(detalhe)) {
      falha.motivo = 'cota-diaria';
      falha.repetir = false;
      falha.mensagem =
        'O limite diário gratuito do provedor de IA foi atingido para o modelo configurado. ' +
        'Configure um modelo reserva (AI_MODEL_FALLBACK) ou tente novamente amanhã.';
    }
    throw falha;
  }

  const dados = await resposta.json().catch(() => null);
  const texto = extrairTexto(dados);
  if (!texto) {
    const motivoFim = dados && dados.choices && dados.choices[0] ? dados.choices[0].finish_reason : null;
    throw new FalhaProvedor({
      motivo: 'resposta-vazia',
      detalhe: `resposta sem texto (finish_reason: ${motivoFim || 'desconhecido'})`,
      repetir: true,
      trocarModelo: true,
      statusApp: 502,
      mensagem: 'A IA devolveu uma resposta vazia. Tente reformular a pergunta.',
    });
  }

  return { texto, modelo: (dados && dados.model) || modelo };
}

// Espera entre tentativas: cresce a cada tentativa (0,8 s → 1,6 s → 3,2 s...),
// respeita o Retry-After do provedor e nunca ultrapassa o tempo que ainda resta.
function calcularEspera(tentativa, falha, restanteMs) {
  const base = env.AI_RETRY_BASE_MS * 2 ** (tentativa - 1);
  const sugerida = falha.retryAfterMs !== null && falha.retryAfterMs !== undefined ? falha.retryAfterMs : 0;
  const espera = Math.max(base, Math.min(sugerida, 8000));
  return Math.max(0, Math.min(espera, restanteMs - 1500));
}

// mensagens: [{ role: 'system' | 'user' | 'assistant', content: '...' }]
async function conversar(mensagens, { temperatura = 0.2 } = {}) {
  if (!estaConfigurada()) {
    throw new ErroApp('Assistente indisponível: a API de IA não está configurada no servidor (AI_API_KEY e AI_MODEL).', 503);
  }

  const inicio = Date.now();
  const prazoFinal = inicio + env.AI_BUDGET_MS;
  const modelos = modelosDisponiveis();
  let extras = parametrosExtras();
  let ultimaFalha = null;
  let tentativasTotais = 0;

  for (const modelo of modelos) {
    let trocar = false;

    for (let tentativa = 1; tentativa <= env.AI_MAX_TENTATIVAS; tentativa++) {
      const restante = prazoFinal - Date.now();
      if (restante < 2000) {
        // Sem tempo para mais uma chamada: devolve a última falha conhecida.
        break;
      }

      tentativasTotais++;
      try {
        const resultado = await chamar(modelo, mensagens, { temperatura, timeoutMs: Math.min(env.AI_TIMEOUT_MS, restante), extras });
        if (tentativasTotais > 1 || modelo !== modelos[0]) {
          console.info(`IA respondeu após ${tentativasTotais} tentativa(s) usando ${resultado.modelo} (${Date.now() - inicio} ms).`);
        }
        return resultado;
      } catch (erro) {
        if (!(erro instanceof FalhaProvedor)) throw erro;
        ultimaFalha = erro;
        console.error(`IA [${modelo}] tentativa ${tentativa}/${env.AI_MAX_TENTATIVAS} falhou (${erro.motivo}${erro.status ? ` ${erro.status}` : ''}):`, erro.message);

        // Pedido recusado com parâmetros opcionais: repete sem eles antes de
        // concluir que o provedor está com problema.
        if (erro.status === 400 && Object.keys(extras).length > 0) {
          console.warn('IA: provedor recusou os parâmetros opcionais; repetindo sem eles.');
          extras = {};
          tentativa--;
          continue;
        }

        if (!erro.repetir) {
          trocar = erro.trocarModelo;
          break;
        }
        trocar = erro.trocarModelo;
        if (tentativa < env.AI_MAX_TENTATIVAS) {
          const espera = calcularEspera(tentativa, erro, prazoFinal - Date.now());
          if (espera > 0) await esperar(espera);
        }
      }
    }

    if (!trocar) break;
  }

  if (!ultimaFalha) {
    throw new ErroApp('A IA demorou demais para responder. Tente novamente em instantes.', 503);
  }
  throw ultimaFalha.paraErroApp();
}

module.exports = { conversar, estaConfigurada, modelosDisponiveis };

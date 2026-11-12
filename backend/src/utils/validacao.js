// -----------------------------------------------------------------------------
// Validação dos dados recebidos pela API.
// Cada função devolve { erros: [...mensagens], dados: {...valores limpos} }.
// Os controllers só seguem adiante quando `erros` está vazio.
// Nunca confie apenas na validação do frontend: tudo é conferido aqui.
// -----------------------------------------------------------------------------
const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;
const TIPOS = ['receita', 'despesa'];
const VALOR_MAXIMO = 999999999999.99; // limite do NUMERIC(14,2)
const PAPEIS_HISTORICO = ['usuario', 'assistente'];

function ehTexto(valor) {
  return typeof valor === 'string';
}

function ehUuid(valor) {
  return ehTexto(valor) && REGEX_UUID.test(valor);
}

function ehEmail(valor) {
  return ehTexto(valor) && valor.length <= 255 && REGEX_EMAIL.test(valor);
}

function ehTipo(valor) {
  return TIPOS.includes(valor);
}

// Aceita apenas 'YYYY-MM-DD' que exista no calendário (rejeita 2026-02-30).
function ehDataIso(valor) {
  if (!ehTexto(valor) || !REGEX_DATA.test(valor)) return false;
  const [ano, mes, dia] = valor.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia;
}

// Aceita número ou texto numérico ("150.50"). Vírgula não é aceita: o
// frontend envia sempre com ponto.
function paraNumero(valor) {
  if (typeof valor === 'number') return valor;
  if (ehTexto(valor) && valor.trim() !== '') return Number(valor);
  return NaN;
}

function ehValorPositivo(valor) {
  const numero = paraNumero(valor);
  return Number.isFinite(numero) && numero > 0 && numero <= VALOR_MAXIMO;
}

function arredondarValor(valor) {
  return Math.round(paraNumero(valor) * 100) / 100;
}

function textoLimpo(valor) {
  return ehTexto(valor) ? valor.trim() : '';
}

// ---------------------------------------------------------------- autenticação
function validarCadastro(corpo = {}) {
  const erros = [];
  const nome = textoLimpo(corpo.nome);
  const email = textoLimpo(corpo.email).toLowerCase();
  const senha = ehTexto(corpo.senha) ? corpo.senha : '';

  if (nome.length < 2 || nome.length > 120) erros.push('Informe um nome com 2 a 120 caracteres.');
  if (!ehEmail(email)) erros.push('Informe um e-mail válido.');
  if (senha.length < 8) erros.push('A senha deve ter pelo menos 8 caracteres.');
  if (senha.length > 72) erros.push('A senha deve ter no máximo 72 caracteres.');

  return { erros, dados: { nome, email, senha } };
}

function validarLogin(corpo = {}) {
  const erros = [];
  const email = textoLimpo(corpo.email).toLowerCase();
  const senha = ehTexto(corpo.senha) ? corpo.senha : '';

  if (!ehEmail(email)) erros.push('Informe um e-mail válido.');
  if (!senha) erros.push('Informe a senha.');

  return { erros, dados: { email, senha } };
}

// ------------------------------------------------------------------ categorias
function validarCategoria(corpo = {}) {
  const erros = [];
  const nome = textoLimpo(corpo.nome);
  const tipo = corpo.tipo;

  if (nome.length < 1 || nome.length > 80) erros.push('Informe um nome de categoria com 1 a 80 caracteres.');
  if (!ehTipo(tipo)) erros.push("O tipo deve ser 'receita' ou 'despesa'.");

  return { erros, dados: { nome, tipo } };
}

// --------------------------------------------------------------- movimentações
function validarMovimentacao(corpo = {}) {
  const erros = [];
  const tipo = corpo.tipo;
  const categoriaId = corpo.categoria_id;
  const descricao = textoLimpo(corpo.descricao);
  const data = corpo.data;

  if (!ehTipo(tipo)) erros.push("O tipo deve ser 'receita' ou 'despesa'.");
  if (!ehUuid(categoriaId)) erros.push('Selecione uma categoria válida.');
  if (descricao.length < 1 || descricao.length > 240) erros.push('Informe uma descrição com 1 a 240 caracteres.');
  if (!ehValorPositivo(corpo.valor)) erros.push('O valor deve ser um número maior que zero.');
  if (!ehDataIso(data)) erros.push('Informe uma data válida no formato AAAA-MM-DD.');

  return {
    erros,
    dados: {
      tipo,
      categoria_id: categoriaId,
      descricao,
      valor: erros.length === 0 ? arredondarValor(corpo.valor) : null,
      data,
    },
  };
}

// --------------------------------------------------------------------- período
// inicio/fim são opcionais; quando os dois vêm, inicio não pode ser maior que fim.
function validarPeriodo(consulta = {}) {
  const erros = [];
  const inicio = textoLimpo(consulta.inicio) || null;
  const fim = textoLimpo(consulta.fim) || null;

  if (inicio && !ehDataIso(inicio)) erros.push('Data inicial inválida (use AAAA-MM-DD).');
  if (fim && !ehDataIso(fim)) erros.push('Data final inválida (use AAAA-MM-DD).');
  if (inicio && fim && erros.length === 0 && inicio > fim) erros.push('A data inicial não pode ser maior que a final.');

  return { erros, dados: { inicio, fim } };
}

function validarFiltrosMovimentacoes(consulta = {}) {
  const periodo = validarPeriodo(consulta);
  const erros = [...periodo.erros];
  const tipo = textoLimpo(consulta.tipo) || null;
  const categoriaId = textoLimpo(consulta.categoria_id) || null;

  if (tipo && !ehTipo(tipo)) erros.push("O filtro de tipo deve ser 'receita' ou 'despesa'.");
  if (categoriaId && !ehUuid(categoriaId)) erros.push('Filtro de categoria inválido.');

  return { erros, dados: { ...periodo.dados, tipo, categoria_id: categoriaId } };
}

// ------------------------------------------------------------------ assistente
function validarPergunta(corpo = {}) {
  const erros = [];
  const pergunta = textoLimpo(corpo.pergunta);
  const periodo = validarPeriodo(corpo);

  // Tela em que o usuário está (opcional; vem do assistente flutuante).
  const tela = textoLimpo(corpo.tela).slice(0, 40) || null;

  // Últimas falas da conversa (opcional): permitem perguntas de continuação
  // ("e como reduzo isso?"). Só os papéis conhecidos, no máximo 6 falas,
  // cada uma limitada a 1500 caracteres. Qualquer coisa fora disso é ignorada.
  const historico = Array.isArray(corpo.historico)
    ? corpo.historico
        .filter((fala) => fala && PAPEIS_HISTORICO.includes(fala.papel) && ehTexto(fala.texto) && fala.texto.trim())
        .slice(-6)
        .map((fala) => ({ papel: fala.papel, texto: fala.texto.trim().slice(0, 1500) }))
    : [];

  if (pergunta.length < 2) erros.push('Digite uma pergunta.');
  if (pergunta.length > 1500) erros.push('A pergunta deve ter no máximo 1500 caracteres.');
  erros.push(...periodo.erros);

  return { erros, dados: { pergunta, tela, historico, ...periodo.dados } };
}

module.exports = {
  TIPOS,
  ehUuid,
  ehEmail,
  ehTipo,
  ehDataIso,
  ehValorPositivo,
  arredondarValor,
  validarCadastro,
  validarLogin,
  validarCategoria,
  validarMovimentacao,
  validarPeriodo,
  validarFiltrosMovimentacoes,
  validarPergunta,
};

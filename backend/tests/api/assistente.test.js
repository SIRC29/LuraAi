// Testes do assistente de IA: banco simulado + API de IA simulada (fetch).
jest.mock('../../src/config/db', () => require('./dbFalso'));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const dbFalso = require('./dbFalso');
const { env } = require('../../src/config/env');
const { montarContextoFinanceiro, RESPOSTA_SEM_DADOS } = require('../../src/services/assistenteService');

const USUARIO = { id: '3f2b7a2e-4c1d-4e6a-9b3f-1a2b3c4d5e6f', nome: 'Maria', email: 'maria@exemplo.com' };
const token = jwt.sign({ sub: USUARIO.id }, process.env.JWT_SECRET);
const autenticado = (req) => req.set('Authorization', `Bearer ${token}`);
const fetchOriginal = global.fetch;

function simularBanco(quantidade) {
  dbFalso.responder('FROM usuarios WHERE id =', { rows: [USUARIO] });
  dbFalso.responder('AS despesas, COUNT(*)::int AS quantidade', { rows: [{ receitas: quantidade ? 10000 : 0, despesas: quantidade ? 7500 : 0, quantidade }] });
  dbFalso.responder('GROUP BY c.id, c.nome', (sql, params) => ({
    rows: params[1] === 'despesa' && quantidade ? [{ id: 'f', nome: 'Fornecedores', total: 4500, quantidade: 4 }, { id: 'a', nome: 'Aluguel', total: 3000, quantidade: 1 }] : [],
  }));
  dbFalso.responder("DATE_TRUNC('month'", { rows: [] });
  dbFalso.responder('LIMIT $', (sql, params) => ({
    rows: quantidade ? [{ id: 'm1', categoria_id: 'f', categoria: 'Fornecedores', tipo: 'despesa', descricao: 'Farinha', valor: 4500, data: '2026-10-02' }] : [],
  }));
}

function simularIa(implementacao) {
  global.fetch = jest.fn(implementacao);
}

beforeEach(() => {
  // Os erros do provedor são registrados no console pelo backend; aqui ficam silenciosos.
  jest.spyOn(console, 'error').mockImplementation(() => {});
  dbFalso.limpar();
  env.AI_API_KEY = 'chave-de-teste';
  env.AI_MODEL = 'modelo-de-teste';
  env.AI_BASE_URL = 'https://ia.exemplo/v1';
});

afterEach(() => {
  global.fetch = fetchOriginal;
  console.error.mockRestore();
});

describe('POST /api/assistente/perguntar', () => {
  test('pergunta vazia → 400', async () => {
    dbFalso.responder('FROM usuarios WHERE id =', { rows: [USUARIO] });
    const resposta = await autenticado(request(app).post('/api/assistente/perguntar')).send({ pergunta: '' });
    expect(resposta.status).toBe(400);
  });

  test('usuário sem movimentações recebe orientação sem chamar a IA', async () => {
    simularBanco(0);
    simularIa(() => {
      throw new Error('não deveria chamar a IA');
    });
    const resposta = await autenticado(request(app).post('/api/assistente/perguntar')).send({ pergunta: 'Qual é minha maior despesa?' });
    expect(resposta.status).toBe(200);
    expect(resposta.body.data.fonte).toBe('sistema');
    expect(resposta.body.data.resposta).toBe(RESPOSTA_SEM_DADOS);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('IA não configurada → 503 amigável', async () => {
    env.AI_API_KEY = '';
    simularBanco(5);
    const resposta = await autenticado(request(app).post('/api/assistente/perguntar')).send({ pergunta: 'Como aumentar meu lucro?' });
    expect(resposta.status).toBe(503);
    expect(resposta.body.error.message).toMatch(/não está configurada/);
  });

  test('envia o contexto financeiro real à IA e devolve a resposta', async () => {
    simularBanco(5);
    simularIa(async (url, opcoes) => ({
      ok: true,
      status: 200,
      json: async () => ({ model: 'modelo-de-teste', choices: [{ message: { content: '  Sua maior despesa é Fornecedores.  ' } }] }),
    }));

    const resposta = await autenticado(request(app).post('/api/assistente/perguntar')).send({ pergunta: 'Qual é minha maior despesa?', inicio: '2026-10-01', fim: '2026-10-31' });
    expect(resposta.status).toBe(200);
    expect(resposta.body.data).toMatchObject({ resposta: 'Sua maior despesa é Fornecedores.', fonte: 'ia', modelo: 'modelo-de-teste' });
    expect(resposta.body.data.resumo).toMatchObject({ receitas: 10000, despesas: 7500, resultado: 2500 });

    // O que foi enviado ao provedor
    const [url, opcoes] = global.fetch.mock.calls[0];
    expect(url).toBe('https://ia.exemplo/v1/chat/completions');
    expect(opcoes.headers.Authorization).toBe('Bearer chave-de-teste');
    const corpo = JSON.parse(opcoes.body);
    expect(corpo.model).toBe('modelo-de-teste');
    expect(corpo.messages[0].role).toBe('system');
    expect(corpo.messages[0].content).toMatch(/Nunca invente/);
    expect(corpo.messages[1].content).toMatch(/Total de receitas: R\$\s?10\.000,00/);
    expect(corpo.messages[1].content).toMatch(/Fornecedores: R\$\s?4\.500,00 \(60,0% das despesas/);
    expect(corpo.messages[1].content).toMatch(/PERGUNTA: Qual é minha maior despesa\?/);
    expect(corpo.messages[1].content).toMatch(/de 01\/10\/2026 a 31\/10\/2026/);
    expect(corpo.messages[1].content).not.toMatch(/TELA EM QUE O USUÁRIO ESTÁ/);
  });

  test('o assistente flutuante informa a tela e ela vai no contexto', async () => {
    simularBanco(5);
    simularIa(async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'ok' } }] }) }));
    const resposta = await autenticado(request(app).post('/api/assistente/perguntar')).send({ pergunta: 'Como cadastro uma despesa aqui?', tela: 'Movimentações' });
    expect(resposta.status).toBe(200);
    const corpo = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(corpo.messages[1].content).toMatch(/TELA EM QUE O USUÁRIO ESTÁ AGORA: Movimentações\./);
  });

  test('provedor de IA fora do ar → 502 amigável', async () => {
    simularBanco(5);
    simularIa(async () => ({ ok: false, status: 500, text: async () => 'erro interno do provedor' }));
    const resposta = await autenticado(request(app).post('/api/assistente/perguntar')).send({ pergunta: 'Como aumentar meu lucro?' });
    expect(resposta.status).toBe(502);
    expect(resposta.body.error.message).toMatch(/não respondeu corretamente/);
  });

  test('chave recusada → 503; falha de rede → 503', async () => {
    simularBanco(5);
    simularIa(async () => ({ ok: false, status: 401, text: async () => 'unauthorized' }));
    const recusada = await autenticado(request(app).post('/api/assistente/perguntar')).send({ pergunta: 'Onde estou gastando mais?' });
    expect(recusada.status).toBe(503);
    expect(recusada.body.error.message).toMatch(/chave da API de IA foi recusada/);

    dbFalso.limpar();
    simularBanco(5);
    simularIa(async () => {
      throw new TypeError('fetch failed');
    });
    const rede = await autenticado(request(app).post('/api/assistente/perguntar')).send({ pergunta: 'Onde estou gastando mais?' });
    expect(rede.status).toBe(503);
    expect(rede.body.error.message).toMatch(/Não foi possível conectar/);
  });

  test('resposta vazia da IA → 502', async () => {
    simularBanco(5);
    simularIa(async () => ({ ok: true, status: 200, json: async () => ({ choices: [] }) }));
    const resposta = await autenticado(request(app).post('/api/assistente/perguntar')).send({ pergunta: 'Como está meu mês?' });
    expect(resposta.status).toBe(502);
  });
});

describe('montarContextoFinanceiro', () => {
  test('descreve totais, categorias, comparação e movimentações em texto', () => {
    const texto = montarContextoFinanceiro(
      {
        periodo: { descricao: 'de 01/10/2026 a 31/10/2026' },
        totais: { receitas: 1000, despesas: 1200, resultado: -200, margem: -20, situacao: 'prejuizo', quantidadeMovimentacoes: 3 },
        despesasPorCategoria: [{ nome: 'Aluguel', total: 1200, percentual: 100, quantidade: 1 }],
        receitasPorCategoria: [{ nome: 'Vendas', total: 1000, percentual: 100, quantidade: 2 }],
        historicoMensal: [{ mes: '2026-10', receitas: 1000, despesas: 1200, resultado: -200 }],
        comparacao: {
          periodoAnterior: { inicio: '2026-08-31', fim: '2026-09-30' },
          anterior: { receitas: 900, despesas: 900, resultado: 0, quantidadeMovimentacoes: 2 },
          variacao: { receitas: 11.11, despesas: 33.33 },
        },
        categoriasEmAlta: [{ nome: 'Aluguel', totalAnterior: 900, totalAtual: 1200, variacaoPercentual: 33.33 }],
      },
      [{ data: '2026-10-05', tipo: 'despesa', categoria: 'Aluguel', descricao: 'Aluguel da loja', valor: 1200 }]
    );
    expect(texto).toMatch(/situação: PREJUÍZO/);
    expect(texto).toMatch(/Margem de lucro: -20,0%/);
    expect(texto).toMatch(/Aluguel: R\$\s?1\.200,00 \(100,0% das despesas, 1 lançamento/);
    expect(texto).toMatch(/variação: \+33,3%/);
    expect(texto).toMatch(/de R\$\s?900,00 para R\$\s?1\.200,00 \(\+33,3%\)/);
    expect(texto).toMatch(/05\/10\/2026 \| despesa \| Aluguel \| Aluguel da loja/);
  });
});

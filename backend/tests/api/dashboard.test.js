// Testes do dashboard: confere que os indicadores saem certos a partir dos
// números brutos do banco (simulado) e que o período é respeitado.
jest.mock('../../src/config/db', () => require('./dbFalso'));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const dbFalso = require('./dbFalso');

const USUARIO = { id: '3f2b7a2e-4c1d-4e6a-9b3f-1a2b3c4d5e6f', nome: 'Maria', email: 'maria@exemplo.com' };
const token = jwt.sign({ sub: USUARIO.id }, process.env.JWT_SECRET);
const autenticado = (req) => req.set('Authorization', `Bearer ${token}`);

const PERIODO = { inicio: '2026-10-01', fim: '2026-10-31' };

// Simula o banco com um mês atual e um anterior.
function simularBanco({ atual, anterior, despesasAtuais, despesasAnteriores, receitasAtuais = [] }) {
  dbFalso.responder('FROM usuarios WHERE id =', { rows: [USUARIO] });

  dbFalso.responder('AS despesas, COUNT(*)::int AS quantidade', (sql, params) => ({
    rows: [params[1] === PERIODO.inicio ? atual : anterior],
  }));

  dbFalso.responder('GROUP BY c.id, c.nome', (sql, params) => {
    const [, tipo, inicio] = params;
    if (tipo === 'receita') return { rows: inicio === PERIODO.inicio ? receitasAtuais : [] };
    return { rows: inicio === PERIODO.inicio ? despesasAtuais : despesasAnteriores };
  });

  dbFalso.responder("DATE_TRUNC('month'", { rows: [{ mes: '2026-10', receitas: atual.receitas, despesas: atual.despesas }] });
  dbFalso.responder('LIMIT $', { rows: [] });
}

beforeEach(() => dbFalso.limpar());

describe('GET /api/dashboard', () => {
  test('calcula receitas, despesas, lucro, margem, percentuais e comparação', async () => {
    simularBanco({
      atual: { receitas: 10000, despesas: 7500, quantidade: 12 },
      anterior: { receitas: 8000, despesas: 7000, quantidade: 10 },
      despesasAtuais: [
        { id: 'f', nome: 'Fornecedores', total: 4500, quantidade: 4 },
        { id: 'a', nome: 'Aluguel', total: 2000, quantidade: 1 },
        { id: 'e', nome: 'Energia', total: 1000, quantidade: 1 },
      ],
      despesasAnteriores: [
        { id: 'f', nome: 'Fornecedores', total: 4000, quantidade: 4 },
        { id: 'a', nome: 'Aluguel', total: 2000, quantidade: 1 },
        { id: 'e', nome: 'Energia', total: 1000, quantidade: 1 },
      ],
      receitasAtuais: [{ id: 'v', nome: 'Vendas', total: 10000, quantidade: 6 }],
    });

    const resposta = await autenticado(request(app).get('/api/dashboard')).query(PERIODO);
    expect(resposta.status).toBe(200);
    const d = resposta.body.data;

    expect(d.periodo).toEqual({ inicio: '2026-10-01', fim: '2026-10-31', descricao: 'de 01/10/2026 a 31/10/2026' });
    expect(d.totais).toEqual({ receitas: 10000, despesas: 7500, resultado: 2500, margem: 25, situacao: 'lucro', quantidadeMovimentacoes: 12 });

    expect(d.despesasPorCategoria.map((c) => [c.nome, c.percentual])).toEqual([
      ['Fornecedores', 60],
      ['Aluguel', 26.67],
      ['Energia', 13.33],
    ]);
    expect(d.receitasPorCategoria[0]).toMatchObject({ nome: 'Vendas', percentual: 100 });

    expect(d.comparacao.periodoAnterior).toEqual({ inicio: '2026-08-31', fim: '2026-09-30' });
    expect(d.comparacao.anterior.resultado).toBe(1000);
    expect(d.comparacao.variacao).toEqual({ receitas: 25, despesas: 7.14 });

    expect(d.categoriasEmAlta).toEqual([{ id: 'f', nome: 'Fornecedores', totalAtual: 4500, totalAnterior: 4000, variacaoPercentual: 12.5 }]);

    expect(d.historicoMensal).toEqual([{ mes: '2026-10', receitas: 10000, despesas: 7500, resultado: 2500 }]);
    expect(d.insights.length).toBeGreaterThanOrEqual(3);
    expect(d.insights.map((i) => i.texto).join(' ')).toMatch(/Fornecedores é a maior despesa/);

    // Todas as consultas do período atual receberam exatamente o período pedido.
    const consultasAtuais = dbFalso.consultasExecutadas.filter((c) => c.params.includes(PERIODO.inicio));
    expect(consultasAtuais.length).toBeGreaterThanOrEqual(4);
    consultasAtuais.forEach((c) => expect(c.params[0]).toBe(USUARIO.id));
  });

  test('prejuízo e margem negativa', async () => {
    simularBanco({
      atual: { receitas: 4000, despesas: 5000, quantidade: 3 },
      anterior: { receitas: 0, despesas: 0, quantidade: 0 },
      despesasAtuais: [{ id: 'a', nome: 'Aluguel', total: 5000, quantidade: 1 }],
      despesasAnteriores: [],
    });
    const resposta = await autenticado(request(app).get('/api/dashboard')).query(PERIODO);
    expect(resposta.body.data.totais).toMatchObject({ resultado: -1000, margem: -25, situacao: 'prejuizo' });
    expect(resposta.body.data.categoriasEmAlta).toEqual([]); // sem histórico anterior
    expect(resposta.body.data.insights[0].tipo).toBe('alerta');
  });

  test('sem receitas: margem não disponível (null) e sem divisão por zero', async () => {
    simularBanco({
      atual: { receitas: 0, despesas: 300, quantidade: 1 },
      anterior: { receitas: 0, despesas: 0, quantidade: 0 },
      despesasAtuais: [{ id: 'a', nome: 'Internet', total: 300, quantidade: 1 }],
      despesasAnteriores: [],
    });
    const resposta = await autenticado(request(app).get('/api/dashboard')).query(PERIODO);
    expect(resposta.body.data.totais.margem).toBeNull();
    expect(resposta.body.data.despesasPorCategoria[0].percentual).toBe(100);
  });

  test('sem movimentações: situação sem_dados e percentuais não calculados', async () => {
    simularBanco({
      atual: { receitas: 0, despesas: 0, quantidade: 0 },
      anterior: { receitas: 0, despesas: 0, quantidade: 0 },
      despesasAtuais: [],
      despesasAnteriores: [],
    });
    const resposta = await autenticado(request(app).get('/api/dashboard')).query(PERIODO);
    expect(resposta.body.data.totais.situacao).toBe('sem_dados');
    expect(resposta.body.data.despesasPorCategoria).toEqual([]);
    expect(resposta.body.data.insights[0].texto).toMatch(/Nenhuma movimentação/);
  });

  test('sem período: todo o histórico e sem comparação', async () => {
    dbFalso.responder('FROM usuarios WHERE id =', { rows: [USUARIO] });
    dbFalso.responder('AS despesas, COUNT(*)::int AS quantidade', (sql, params) => {
      expect(params).toEqual([USUARIO.id]);
      return { rows: [{ receitas: 100, despesas: 50, quantidade: 2 }] };
    });
    dbFalso.responder('GROUP BY c.id, c.nome', { rows: [] });
    dbFalso.responder("DATE_TRUNC('month'", { rows: [] });
    dbFalso.responder('LIMIT $', { rows: [] });

    const resposta = await autenticado(request(app).get('/api/dashboard'));
    expect(resposta.status).toBe(200);
    expect(resposta.body.data.periodo.descricao).toBe('todo o histórico cadastrado');
    expect(resposta.body.data.comparacao).toBeNull();
  });

  test('período inválido → 400', async () => {
    dbFalso.responder('FROM usuarios WHERE id =', { rows: [USUARIO] });
    const invertido = await autenticado(request(app).get('/api/dashboard')).query({ inicio: '2026-11-01', fim: '2026-10-01' });
    expect(invertido.status).toBe(400);
    const formato = await autenticado(request(app).get('/api/dashboard')).query({ inicio: '01/10/2026' });
    expect(formato.status).toBe(400);
  });
});

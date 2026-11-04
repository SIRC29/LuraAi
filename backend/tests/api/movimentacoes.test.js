// Testes de movimentações e categorias com banco simulado.
jest.mock('../../src/config/db', () => require('./dbFalso'));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const dbFalso = require('./dbFalso');

const USUARIO = { id: '3f2b7a2e-4c1d-4e6a-9b3f-1a2b3c4d5e6f', nome: 'Maria', email: 'maria@exemplo.com' };
const CATEGORIA_ID = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const MOVIMENTACAO_ID = '1b2c3d4e-5f60-4718-8293-a4b5c6d7e8f9';
const token = jwt.sign({ sub: USUARIO.id }, process.env.JWT_SECRET);

const autenticado = (requisicao) => requisicao.set('Authorization', `Bearer ${token}`);

const movimentacaoValida = {
  tipo: 'despesa',
  categoria_id: CATEGORIA_ID,
  descricao: 'Conta de luz',
  valor: 89.9,
  data: '2026-10-12',
};

const linhaMovimentacao = {
  id: MOVIMENTACAO_ID,
  categoria_id: CATEGORIA_ID,
  categoria: 'Energia',
  tipo: 'despesa',
  descricao: 'Conta de luz',
  valor: 89.9,
  data: '2026-10-12',
  criado_em: '2026-10-12T10:00:00Z',
  atualizado_em: '2026-10-12T10:00:00Z',
};

beforeEach(() => {
  dbFalso.limpar();
  dbFalso.responder('FROM usuarios WHERE id =', { rows: [USUARIO] });
});

describe('POST /api/movimentacoes — validação', () => {
  test.each([
    ['valor negativo', { valor: -10 }, /maior que zero/],
    ['valor zero', { valor: 0 }, /maior que zero/],
    ['valor em texto', { valor: 'dez' }, /maior que zero/],
    ['categoria inválida', { categoria_id: '123' }, /categoria válida/],
    ['data inexistente', { data: '2026-02-30' }, /data válida/],
    ['tipo inválido', { tipo: 'gasto' }, /receita' ou 'despesa/],
    ['descrição vazia', { descricao: '   ' }, /descrição/],
  ])('%s → 400', async (_, alteracao, mensagem) => {
    const resposta = await autenticado(request(app).post('/api/movimentacoes')).send({ ...movimentacaoValida, ...alteracao });
    expect(resposta.status).toBe(400);
    expect(resposta.body.error.message).toMatch(mensagem);
  });

  test('categoria de outro usuário (não encontrada) → 422', async () => {
    dbFalso.responder('SELECT tipo FROM categorias WHERE id', { rows: [] });
    const resposta = await autenticado(request(app).post('/api/movimentacoes')).send(movimentacaoValida);
    expect(resposta.status).toBe(422);
    expect(resposta.body.error.message).toBe('Categoria não encontrada.');
  });

  test('categoria de tipo diferente → 422', async () => {
    dbFalso.responder('SELECT tipo FROM categorias WHERE id', { rows: [{ tipo: 'receita' }] });
    const resposta = await autenticado(request(app).post('/api/movimentacoes')).send(movimentacaoValida);
    expect(resposta.status).toBe(422);
    expect(resposta.body.error.message).toMatch(/é de receita, mas a movimentação é de despesa/);
  });

  test('movimentação válida → 201 com valor numérico e categoria', async () => {
    dbFalso.responder('SELECT tipo FROM categorias WHERE id', { rows: [{ tipo: 'despesa' }] });
    dbFalso.responder('INSERT INTO movimentacoes', { rows: [{ id: MOVIMENTACAO_ID }] });
    dbFalso.responder('WHERE m.id = $1 AND m.usuario_id = $2', { rows: [linhaMovimentacao] });

    const resposta = await autenticado(request(app).post('/api/movimentacoes')).send({ ...movimentacaoValida, valor: '89.90' });
    expect(resposta.status).toBe(201);
    expect(resposta.body.data).toMatchObject({ id: MOVIMENTACAO_ID, valor: 89.9, categoria: 'Energia', data: '2026-10-12' });

    const insercao = dbFalso.consultasExecutadas.find((c) => c.sql.includes('INSERT INTO movimentacoes'));
    expect(insercao.params).toEqual([USUARIO.id, CATEGORIA_ID, 'despesa', 'Conta de luz', 89.9, '2026-10-12']);
  });
});

describe('Isolamento por usuário', () => {
  test('buscar movimentação de outro usuário → 404', async () => {
    dbFalso.responder('WHERE m.id = $1 AND m.usuario_id = $2', { rows: [] });
    const resposta = await autenticado(request(app).get(`/api/movimentacoes/${MOVIMENTACAO_ID}`));
    expect(resposta.status).toBe(404);
    const consulta = dbFalso.consultasExecutadas.find((c) => c.sql.includes('WHERE m.id = $1'));
    expect(consulta.params).toEqual([MOVIMENTACAO_ID, USUARIO.id]);
  });

  test('id fora do padrão UUID → 404 sem consultar o banco', async () => {
    const resposta = await autenticado(request(app).get('/api/movimentacoes/abc'));
    expect(resposta.status).toBe(404);
    expect(dbFalso.consultasExecutadas.some((c) => c.sql.includes('FROM movimentacoes'))).toBe(false);
  });

  test('excluir movimentação de outro usuário → 404', async () => {
    dbFalso.responder('DELETE FROM movimentacoes', { rows: [], rowCount: 0 });
    const resposta = await autenticado(request(app).delete(`/api/movimentacoes/${MOVIMENTACAO_ID}`));
    expect(resposta.status).toBe(404);
  });

  test('listagem sempre filtra pelo usuário autenticado e aceita filtros', async () => {
    dbFalso.responder('WHERE m.usuario_id = $1', { rows: [linhaMovimentacao] });
    const resposta = await autenticado(request(app).get('/api/movimentacoes')).query({ tipo: 'despesa', inicio: '2026-10-01', fim: '2026-10-31' });
    expect(resposta.status).toBe(200);
    expect(resposta.body.data).toHaveLength(1);
    const consulta = dbFalso.consultasExecutadas.find((c) => c.sql.includes('WHERE m.usuario_id = $1'));
    expect(consulta.params).toEqual([USUARIO.id, 'despesa', '2026-10-01', '2026-10-31']);
  });

  test('filtro de tipo inválido → 400', async () => {
    const resposta = await autenticado(request(app).get('/api/movimentacoes')).query({ tipo: 'outro' });
    expect(resposta.status).toBe(400);
  });
});

describe('PUT /api/movimentacoes/:id', () => {
  test('atualiza e devolve o registro novo', async () => {
    dbFalso.responder('SELECT tipo FROM categorias WHERE id', { rows: [{ tipo: 'despesa' }] });
    dbFalso.responder('UPDATE movimentacoes', { rows: [], rowCount: 1 });
    let chamadas = 0;
    dbFalso.responder('WHERE m.id = $1 AND m.usuario_id = $2', () => {
      chamadas += 1;
      return { rows: [chamadas === 1 ? linhaMovimentacao : { ...linhaMovimentacao, descricao: 'Luz de outubro', valor: 120 }] };
    });

    const resposta = await autenticado(request(app).put(`/api/movimentacoes/${MOVIMENTACAO_ID}`)).send({ ...movimentacaoValida, descricao: 'Luz de outubro', valor: 120 });
    expect(resposta.status).toBe(200);
    expect(resposta.body.data).toMatchObject({ descricao: 'Luz de outubro', valor: 120 });
  });
});

describe('Categorias', () => {
  test('lista as categorias do usuário', async () => {
    dbFalso.responder('GROUP BY c.id ORDER BY c.tipo', { rows: [{ id: CATEGORIA_ID, nome: 'Energia', tipo: 'despesa', quantidade_movimentacoes: 2 }] });
    const resposta = await autenticado(request(app).get('/api/categorias'));
    expect(resposta.status).toBe(200);
    expect(resposta.body.data[0].nome).toBe('Energia');
  });

  test('cria categoria e rejeita nome repetido', async () => {
    dbFalso.responder('LOWER(nome) = LOWER($2)', { rows: [] });
    dbFalso.responder('INSERT INTO categorias', { rows: [{ id: CATEGORIA_ID, nome: 'Seguros', tipo: 'despesa', criado_em: '2026-11-04' }] });
    const criada = await autenticado(request(app).post('/api/categorias')).send({ nome: ' Seguros ', tipo: 'despesa' });
    expect(criada.status).toBe(201);
    expect(criada.body.data).toMatchObject({ nome: 'Seguros', quantidade_movimentacoes: 0 });

    dbFalso.limpar();
    dbFalso.responder('FROM usuarios WHERE id =', { rows: [USUARIO] });
    dbFalso.responder('LOWER(nome) = LOWER($2)', { rows: [{ id: CATEGORIA_ID }] });
    const repetida = await autenticado(request(app).post('/api/categorias')).send({ nome: 'seguros', tipo: 'despesa' });
    expect(repetida.status).toBe(409);
  });

  test('não exclui categoria em uso (409) nem muda o tipo dela', async () => {
    dbFalso.responder('WHERE c.id = $1 AND c.usuario_id = $2', { rows: [{ id: CATEGORIA_ID, nome: 'Energia', tipo: 'despesa', quantidade_movimentacoes: 3 }] });

    const exclusao = await autenticado(request(app).delete(`/api/categorias/${CATEGORIA_ID}`));
    expect(exclusao.status).toBe(409);
    expect(exclusao.body.error.message).toMatch(/3 movimentação/);

    const troca = await autenticado(request(app).put(`/api/categorias/${CATEGORIA_ID}`)).send({ nome: 'Energia', tipo: 'receita' });
    expect(troca.status).toBe(409);
    expect(troca.body.error.message).toMatch(/mudar o tipo/);
  });

  test('categoria inexistente → 404', async () => {
    dbFalso.responder('WHERE c.id = $1 AND c.usuario_id = $2', { rows: [] });
    const resposta = await autenticado(request(app).delete(`/api/categorias/${CATEGORIA_ID}`));
    expect(resposta.status).toBe(404);
  });
});

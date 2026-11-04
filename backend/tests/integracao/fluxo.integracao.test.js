// -----------------------------------------------------------------------------
// Teste de INTEGRAÇÃO: percorre o fluxo completo contra o banco real
// (Supabase) configurado em backend/.env. Executar com:
//     npm run test:integracao
// Cria usuários com e-mail único e os apaga no final (cascata limpa tudo).
// Não roda no `npm test` comum para não depender de rede.
// -----------------------------------------------------------------------------
const request = require('supertest');
const { env } = require('../../src/config/env');

const bancoConfigurado = env.DATABASE_URL && !env.DATABASE_URL.includes('SEU_PROJETO');
const descrever = bancoConfigurado ? describe : describe.skip;

if (!bancoConfigurado) {
  console.warn('Teste de integração pulado: DATABASE_URL não configurado em backend/.env.');
}

descrever('Fluxo completo com o banco real', () => {
  const app = require('../../src/app');
  const db = require('../../src/config/db');
  const sufixo = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const emailA = `teste-a-${sufixo}@lucrai.test`;
  const emailB = `teste-b-${sufixo}@lucrai.test`;
  const senha = 'Senha@123';
  let tokenA;
  let tokenB;
  let categoriaDespesa;
  let categoriaReceita;
  let movimentacaoId;

  afterAll(async () => {
    await db.query('DELETE FROM usuarios WHERE email = ANY($1)', [[emailA, emailB]]);
    await db.encerrar();
  });

  test('banco responde', async () => {
    const agora = await db.testarConexao();
    expect(agora).toBeInstanceOf(Date);
  });

  test('cadastro válido e e-mail duplicado', async () => {
    const ok = await request(app).post('/api/auth/register').send({ nome: 'Usuário A', email: emailA, senha });
    expect(ok.status).toBe(201);
    const duplicado = await request(app).post('/api/auth/register').send({ nome: 'Outro', email: emailA.toUpperCase(), senha });
    expect(duplicado.status).toBe(409);
    const b = await request(app).post('/api/auth/register').send({ nome: 'Usuário B', email: emailB, senha });
    expect(b.status).toBe(201);
  });

  test('login correto e incorreto', async () => {
    const errado = await request(app).post('/api/auth/login').send({ email: emailA, senha: 'errada123' });
    expect(errado.status).toBe(401);
    const certo = await request(app).post('/api/auth/login').send({ email: emailA, senha });
    expect(certo.status).toBe(200);
    tokenA = certo.body.data.token;
    const certoB = await request(app).post('/api/auth/login').send({ email: emailB, senha });
    tokenB = certoB.body.data.token;
  });

  test('categorias padrão foram criadas no cadastro', async () => {
    const resposta = await request(app).get('/api/categorias').set('Authorization', `Bearer ${tokenA}`);
    expect(resposta.status).toBe(200);
    expect(resposta.body.data.length).toBe(16);
    categoriaDespesa = resposta.body.data.find((c) => c.nome === 'Fornecedores' && c.tipo === 'despesa');
    categoriaReceita = resposta.body.data.find((c) => c.nome === 'Vendas' && c.tipo === 'receita');
    expect(categoriaDespesa).toBeTruthy();
  });

  test('cadastra receita e despesa; rejeita valor negativo e categoria de outro tipo', async () => {
    const receita = await request(app).post('/api/movimentacoes').set('Authorization', `Bearer ${tokenA}`)
      .send({ tipo: 'receita', categoria_id: categoriaReceita.id, descricao: 'Vendas de teste', valor: 1000, data: '2026-10-10' });
    expect(receita.status).toBe(201);
    expect(receita.body.data.valor).toBe(1000);
    expect(receita.body.data.data).toBe('2026-10-10');

    const despesa = await request(app).post('/api/movimentacoes').set('Authorization', `Bearer ${tokenA}`)
      .send({ tipo: 'despesa', categoria_id: categoriaDespesa.id, descricao: 'Insumos de teste', valor: 750.5, data: '2026-10-15' });
    expect(despesa.status).toBe(201);
    movimentacaoId = despesa.body.data.id;

    const negativo = await request(app).post('/api/movimentacoes').set('Authorization', `Bearer ${tokenA}`)
      .send({ tipo: 'despesa', categoria_id: categoriaDespesa.id, descricao: 'x', valor: -5, data: '2026-10-15' });
    expect(negativo.status).toBe(400);

    const tipoErrado = await request(app).post('/api/movimentacoes').set('Authorization', `Bearer ${tokenA}`)
      .send({ tipo: 'receita', categoria_id: categoriaDespesa.id, descricao: 'x', valor: 5, data: '2026-10-15' });
    expect(tipoErrado.status).toBe(422);
  });

  test('dashboard calcula lucro, margem e percentuais do período', async () => {
    const resposta = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${tokenA}`).query({ inicio: '2026-10-01', fim: '2026-10-31' });
    expect(resposta.status).toBe(200);
    expect(resposta.body.data.totais).toMatchObject({ receitas: 1000, despesas: 750.5, resultado: 249.5, margem: 24.95, situacao: 'lucro', quantidadeMovimentacoes: 2 });
    expect(resposta.body.data.despesasPorCategoria[0]).toMatchObject({ nome: 'Fornecedores', total: 750.5, percentual: 100 });

    const foraDoPeriodo = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${tokenA}`).query({ inicio: '2026-09-01', fim: '2026-09-30' });
    expect(foraDoPeriodo.body.data.totais.quantidadeMovimentacoes).toBe(0);
  });

  test('usuário B não enxerga nem altera dados do usuário A', async () => {
    const buscar = await request(app).get(`/api/movimentacoes/${movimentacaoId}`).set('Authorization', `Bearer ${tokenB}`);
    expect(buscar.status).toBe(404);

    const usarCategoriaAlheia = await request(app).post('/api/movimentacoes').set('Authorization', `Bearer ${tokenB}`)
      .send({ tipo: 'despesa', categoria_id: categoriaDespesa.id, descricao: 'invasão', valor: 1, data: '2026-10-15' });
    expect(usarCategoriaAlheia.status).toBe(422);

    const lista = await request(app).get('/api/movimentacoes').set('Authorization', `Bearer ${tokenB}`);
    expect(lista.body.data).toEqual([]);
  });

  test('edita, bloqueia exclusão de categoria em uso, exclui movimentação', async () => {
    const edicao = await request(app).put(`/api/movimentacoes/${movimentacaoId}`).set('Authorization', `Bearer ${tokenA}`)
      .send({ tipo: 'despesa', categoria_id: categoriaDespesa.id, descricao: 'Insumos editados', valor: 800, data: '2026-10-16' });
    expect(edicao.status).toBe(200);
    expect(edicao.body.data).toMatchObject({ descricao: 'Insumos editados', valor: 800, data: '2026-10-16' });

    const excluirCategoria = await request(app).delete(`/api/categorias/${categoriaDespesa.id}`).set('Authorization', `Bearer ${tokenA}`);
    expect(excluirCategoria.status).toBe(409);

    const excluir = await request(app).delete(`/api/movimentacoes/${movimentacaoId}`).set('Authorization', `Bearer ${tokenA}`);
    expect(excluir.status).toBe(200);

    const depois = await request(app).get(`/api/movimentacoes/${movimentacaoId}`).set('Authorization', `Bearer ${tokenA}`);
    expect(depois.status).toBe(404);
  });

  test('assistente responde (IA configurada) ou avisa que está indisponível', async () => {
    const resposta = await request(app).post('/api/assistente/perguntar').set('Authorization', `Bearer ${tokenA}`).send({ pergunta: 'Qual é minha maior despesa?' });
    if (env.AI_API_KEY && env.AI_MODEL) {
      expect([200, 502, 503]).toContain(resposta.status);
      if (resposta.status === 200) expect(resposta.body.data.resposta.length).toBeGreaterThan(10);
    } else {
      expect(resposta.status).toBe(503);
    }
  });
});

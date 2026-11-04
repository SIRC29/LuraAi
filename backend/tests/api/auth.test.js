// Testes da autenticação com banco simulado (tests/api/dbFalso.js).
jest.mock('../../src/config/db', () => require('./dbFalso'));

const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const dbFalso = require('./dbFalso');

const USUARIO = { id: '3f2b7a2e-4c1d-4e6a-9b3f-1a2b3c4d5e6f', nome: 'Maria', email: 'maria@exemplo.com' };

beforeEach(() => dbFalso.limpar());

describe('POST /api/auth/register', () => {
  test('rejeita dados inválidos com a lista de erros', async () => {
    const resposta = await request(app).post('/api/auth/register').send({ nome: 'M', email: 'errado', senha: '123' });
    expect(resposta.status).toBe(400);
    expect(resposta.body.success).toBe(false);
    expect(resposta.body.error.detalhes).toHaveLength(3);
  });

  test('rejeita e-mail já cadastrado com 409', async () => {
    dbFalso.responder('SELECT id FROM usuarios WHERE email', { rows: [{ id: USUARIO.id }] });
    const resposta = await request(app).post('/api/auth/register').send({ nome: 'Maria', email: 'Maria@Exemplo.com', senha: 'Senha@123' });
    expect(resposta.status).toBe(409);
    expect(resposta.body.error.message).toMatch(/já está cadastrado/);
  });

  test('cadastra usuário, cria categorias padrão e não devolve o hash', async () => {
    dbFalso.responder('SELECT id FROM usuarios WHERE email', { rows: [] });
    dbFalso.responder('INSERT INTO usuarios', { rows: [{ ...USUARIO, criado_em: '2026-11-04T10:00:00Z' }] });
    dbFalso.responder('INSERT INTO categorias', { rows: [] });

    const resposta = await request(app).post('/api/auth/register').send({ nome: 'Maria', email: 'Maria@Exemplo.com', senha: 'Senha@123' });
    expect(resposta.status).toBe(201);
    expect(resposta.body.data.usuario).toMatchObject({ nome: 'Maria', email: 'maria@exemplo.com' });
    expect(resposta.body.data.usuario.senha_hash).toBeUndefined();

    const insercoesCategoria = dbFalso.consultasExecutadas.filter((c) => c.sql.includes('INSERT INTO categorias'));
    expect(insercoesCategoria).toHaveLength(16);
    // A senha gravada é um hash bcrypt, nunca o texto puro.
    const insercaoUsuario = dbFalso.consultasExecutadas.find((c) => c.sql.includes('INSERT INTO usuarios'));
    expect(insercaoUsuario.params[2]).toMatch(/^\$2[aby]\$/);
    expect(insercaoUsuario.params[2]).not.toBe('Senha@123');
  });
});

describe('POST /api/auth/login', () => {
  test('rejeita campos vazios', async () => {
    const resposta = await request(app).post('/api/auth/login').send({});
    expect(resposta.status).toBe(400);
  });

  test('login incorreto devolve 401 sem dizer se o e-mail existe', async () => {
    dbFalso.responder('senha_hash FROM usuarios WHERE email', { rows: [] });
    const resposta = await request(app).post('/api/auth/login').send({ email: 'ninguem@exemplo.com', senha: 'qualquer1' });
    expect(resposta.status).toBe(401);
    expect(resposta.body.error.message).toBe('E-mail ou senha incorretos.');
  });

  test('senha errada também devolve 401', async () => {
    const hash = await bcrypt.hash('Senha@123', 4);
    dbFalso.responder('senha_hash FROM usuarios WHERE email', { rows: [{ ...USUARIO, senha_hash: hash }] });
    const resposta = await request(app).post('/api/auth/login').send({ email: USUARIO.email, senha: 'Errada@123' });
    expect(resposta.status).toBe(401);
  });

  test('login correto devolve token e o token abre /auth/me', async () => {
    const hash = await bcrypt.hash('Senha@123', 4);
    dbFalso.responder('senha_hash FROM usuarios WHERE email', { rows: [{ ...USUARIO, senha_hash: hash }] });
    dbFalso.responder('FROM usuarios WHERE id =', { rows: [USUARIO] });

    const login = await request(app).post('/api/auth/login').send({ email: USUARIO.email, senha: 'Senha@123' });
    expect(login.status).toBe(200);
    expect(login.body.data.token).toBeTruthy();
    expect(login.body.data.usuario).toEqual(USUARIO);

    const eu = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.data.token}`);
    expect(eu.status).toBe(200);
    expect(eu.body.data.usuario).toEqual(USUARIO);
  });
});

describe('Proteção das rotas', () => {
  test('sem token → 401', async () => {
    const resposta = await request(app).get('/api/categorias');
    expect(resposta.status).toBe(401);
    expect(resposta.body).toEqual({ success: false, error: { message: 'Token não informado. Faça login para continuar.' } });
  });

  test('token inválido → 401', async () => {
    const resposta = await request(app).get('/api/dashboard').set('Authorization', 'Bearer token-falso');
    expect(resposta.status).toBe(401);
    expect(resposta.body.error.message).toBe('Token inválido.');
  });

  test('token expirado → 401 com mensagem de sessão expirada', async () => {
    const expirado = jwt.sign({ sub: USUARIO.id }, process.env.JWT_SECRET, { expiresIn: -10 });
    const resposta = await request(app).get('/api/movimentacoes').set('Authorization', `Bearer ${expirado}`);
    expect(resposta.status).toBe(401);
    expect(resposta.body.error.message).toMatch(/expirada/);
  });

  test('token válido de usuário apagado → 401', async () => {
    dbFalso.responder('FROM usuarios WHERE id =', { rows: [] });
    const token = jwt.sign({ sub: USUARIO.id }, process.env.JWT_SECRET);
    const resposta = await request(app).get('/api/categorias').set('Authorization', `Bearer ${token}`);
    expect(resposta.status).toBe(401);
  });
});

describe('Respostas padronizadas', () => {
  test('health', async () => {
    const resposta = await request(app).get('/api/health');
    expect(resposta.status).toBe(200);
    expect(resposta.body.success).toBe(true);
    expect(resposta.body.data.status).toBe('ok');
  });

  test('rota inexistente → 404 padronizado', async () => {
    const resposta = await request(app).get('/api/nao-existe');
    expect(resposta.status).toBe(404);
    expect(resposta.body.success).toBe(false);
  });

  test('JSON malformado → 400 amigável', async () => {
    const resposta = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
    expect(resposta.status).toBe(400);
    expect(resposta.body.error.message).toMatch(/JSON válido/);
  });
});

describe('CORS', () => {
  test('a própria origem da página (qualquer domínio) e as de FRONTEND_ORIGIN são aceitas', async () => {
    const propria = await request(app).get('/api/health').set('Host', 'localhost:3000').set('Origin', 'http://localhost:3000');
    expect(propria.status).toBe(200);
    expect(propria.headers['access-control-allow-origin']).toBe('http://localhost:3000');

    // Na Vercel: Host é o domínio público, o proxy informa https em X-Forwarded-Proto
    // e o app confia no proxy (app.set('trust proxy'), ligado quando VERCEL=1).
    app.set('trust proxy', 1);
    const vercel = await request(app).get('/api/health').set('Host', 'lucrai.vercel.app').set('X-Forwarded-Proto', 'https').set('Origin', 'https://lucrai.vercel.app');
    app.set('trust proxy', false);
    expect(vercel.status).toBe(200);
    expect(vercel.headers['access-control-allow-origin']).toBe('https://lucrai.vercel.app');

    const liveServer = await request(app).get('/api/health').set('Origin', 'http://localhost:5500');
    expect(liveServer.status).toBe(200);
  });

  test('origem desconhecida → 403 amigável', async () => {
    const resposta = await request(app).get('/api/health').set('Origin', 'https://site-estranho.com');
    expect(resposta.status).toBe(403);
    expect(resposta.body.error.message).toMatch(/CORS/);
  });
});

describe('Erros de banco viram mensagens que explicam a causa', () => {
  test.each([
    ['42P01', /Execute database\/schema.sql/],
    ['ENETUNREACH', /pooler do Supabase/],
    ['28P01', /senha do banco/],
  ])('código %s → 503 com orientação', async (codigo, esperado) => {
    dbFalso.responder('senha_hash FROM usuarios WHERE email', () => {
      const erro = new Error('falha simulada');
      erro.code = codigo;
      throw erro;
    });
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const resposta = await request(app).post('/api/auth/login').send({ email: 'a@b.co', senha: 'Senha@123' });
    console.error.mockRestore();
    expect(resposta.status).toBe(503);
    expect(resposta.body.error.message).toMatch(esperado);
  });
});

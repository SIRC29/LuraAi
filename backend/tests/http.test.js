const request=require('supertest');
const app=require('../src/app');
describe('API LucrAI',()=>{
  test('health retorna status ok',async()=>{
    const response=await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('ok');
  });
  test('rota inexistente retorna 404 padronizado',async()=>{
    const response=await request(app).get('/rota-inexistente');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
  test('rota protegida sem token retorna 401',async()=>{
    const response=await request(app).get('/api/categorias');
    expect(response.status).toBe(401);
  });
});

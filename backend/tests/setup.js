// Executado antes de cada arquivo de teste (jest.setupFiles).
// Define o mínimo de ambiente para o app carregar sem um .env real.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres';
process.env.JWT_EXPIRES_IN = '1h';
process.env.SERVIR_FRONTEND = 'false';

// Configuração do Jest para os testes de INTEGRAÇÃO (banco real).
// Uso: npm run test:integracao
module.exports = {
  testEnvironment: 'node',
  testTimeout: 30000,
  setupFiles: ['<rootDir>/tests/setup.js'],
  testMatch: ['<rootDir>/tests/integracao/**/*.test.js'],
};

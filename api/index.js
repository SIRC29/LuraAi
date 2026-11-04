// -----------------------------------------------------------------------------
// Ponto de entrada SERVERLESS (Vercel).
// A Vercel transforma este arquivo numa função que recebe todas as requisições
// de /api/* (ver vercel.json) e as entrega ao mesmo app Express usado
// localmente. O server.js (que abre uma porta) não é usado na Vercel.
// Variáveis de ambiente vêm do painel da Vercel, não de um .env.
// -----------------------------------------------------------------------------
module.exports = require('../backend/src/app');

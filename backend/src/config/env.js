// -----------------------------------------------------------------------------
// Configuração de ambiente
// Lê o arquivo backend/.env (via dotenv) e centraliza o acesso às variáveis.
// Nenhum outro arquivo deve ler process.env diretamente: tudo passa por aqui.
// -----------------------------------------------------------------------------
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 3000,

  // Rodando como função serverless na Vercel? (a Vercel define VERCEL=1)
  SERVERLESS: Boolean(process.env.VERCEL),

  // Banco de dados (Supabase ou PostgreSQL local)
  DATABASE_URL: process.env.DATABASE_URL || '',
  DB_SSL: process.env.DB_SSL, // 'true' | 'false' | vazio (detecta pelo endereço)
  // Conexões simultâneas por processo. Em serverless cada instância é pequena
  // e efêmera, por isso o padrão lá é bem menor.
  DB_POOL_MAX: Number(process.env.DB_POOL_MAX) || (process.env.VERCEL ? 2 : 10),

  // Autenticação
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',

  // Frontend: origens autorizadas no CORS (separadas por vírgula) e se o
  // backend deve servir a pasta frontend/ como arquivos estáticos.
  FRONTEND_ORIGIN: (process.env.FRONTEND_ORIGIN || 'http://localhost:5500,http://127.0.0.1:5500')
    .split(',')
    .map((origem) => origem.trim())
    .filter(Boolean),
  SERVIR_FRONTEND: process.env.SERVIR_FRONTEND !== 'false',

  // Inteligência artificial (API compatível com o padrão Chat Completions)
  AI_API_KEY: process.env.AI_API_KEY || '',
  AI_BASE_URL: (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
  AI_MODEL: process.env.AI_MODEL || '',
  AI_TIMEOUT_MS: Number(process.env.AI_TIMEOUT_MS) || 30000,
};

// Chamado pelo server.js antes de subir a API. Explica exatamente o que falta.
function validarAmbiente() {
  const obrigatorias = ['DATABASE_URL', 'JWT_SECRET'];
  const faltando = obrigatorias.filter((nome) => !env[nome]);

  if (faltando.length > 0) {
    throw new Error(
      `Variáveis de ambiente obrigatórias não configuradas: ${faltando.join(', ')}. ` +
        'Copie backend/.env.example para backend/.env e preencha os valores.'
    );
  }

  if (env.JWT_SECRET.length < 32) {
    console.warn('AVISO: JWT_SECRET curto. Use um segredo com pelo menos 32 caracteres aleatórios.');
  }

  if (!env.AI_API_KEY || !env.AI_MODEL) {
    console.warn('AVISO: AI_API_KEY/AI_MODEL não configurados. O assistente de IA ficará indisponível.');
  }
}

module.exports = { env, validarAmbiente };

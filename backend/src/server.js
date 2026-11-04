// -----------------------------------------------------------------------------
// Ponto de entrada: valida o ambiente, testa o banco e sobe a API.
// -----------------------------------------------------------------------------
const { env, validarAmbiente } = require('./config/env');

async function iniciar() {
  validarAmbiente();

  const db = require('./config/db');
  const app = require('./app');

  try {
    const agora = await db.testarConexao();
    console.log(`Banco de dados conectado (horário do servidor: ${agora.toISOString()}).`);
  } catch (erro) {
    console.error('Não foi possível conectar ao banco de dados:', erro.message);
    console.error('Confira DATABASE_URL no backend/.env. No Supabase, use a connection string do');
    console.error('"Session pooler" (porta 5432, IPv4) e a senha definida em Project Settings → Database.');
    process.exit(1);
  }

  const servidor = app.listen(env.PORT);

  servidor.on('error', (erro) => {
    if (erro.code === 'EADDRINUSE') {
      console.error(`A porta ${env.PORT} já está em uso (outra instância da API?). Encerre-a ou mude PORT no backend/.env.`);
    } else {
      console.error('Falha ao iniciar o servidor:', erro.message);
    }
    process.exit(1);
  });

  servidor.on('listening', () => {
    console.log(`LucrAI API no ar em http://localhost:${env.PORT}/api`);
    if (env.SERVIR_FRONTEND) console.log(`Frontend disponível em http://localhost:${env.PORT}/login.html`);
    console.log(`Assistente de IA: ${env.AI_API_KEY && env.AI_MODEL ? `configurado (${env.AI_MODEL})` : 'NÃO configurado'}`);
  });

  // Encerramento limpo (Ctrl+C / parada do container).
  const encerrar = () => {
    console.log('Encerrando a API...');
    servidor.close(() => db.encerrar().finally(() => process.exit(0)));
  };
  process.on('SIGINT', encerrar);
  process.on('SIGTERM', encerrar);
}

iniciar().catch((erro) => {
  console.error(erro.message);
  process.exit(1);
});

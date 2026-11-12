// -----------------------------------------------------------------------------
// Montagem do aplicativo Express (sem abrir a porta — isso é no server.js,
// o que permite aos testes importarem o app sem subir um servidor).
// -----------------------------------------------------------------------------
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { env } = require('./config/env');
const rotas = require('./routes');
const errorHandler = require('./middlewares/errorHandler');
const { falha } = require('./utils/http');
const { ErroApp } = require('./utils/erros');

const app = express();

// Atrás do proxy da Vercel o IP real vem no cabeçalho X-Forwarded-For;
// sem isso o rate limit contaria todo mundo como o mesmo IP (o do proxy).
if (env.SERVERLESS) app.set('trust proxy', 1);

// Cabeçalhos de segurança. A CSP permite scripts próprios + Chart.js do cdnjs,
// e a fonte Hanken Grotesk do Google Fonts (CSS em fonts.googleapis.com,
// arquivos em fonts.gstatic.com).
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://cdnjs.cloudflare.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// CORS: podem chamar a API a partir do navegador
//   - a própria origem que serviu a página (localhost:3000, o domínio da Vercel...);
//   - as origens listadas em FRONTEND_ORIGIN (Live Server, outro servidor estático).
// Requisições sem origem (Postman, Thunder Client, testes) passam.
const origensPermitidas = new Set(env.FRONTEND_ORIGIN);
app.use(
  cors((req, callback) => {
    const origem = req.headers.origin;
    const origemPropria = `${req.protocol}://${req.get('host')}`;
    const permitida = !origem || origem === origemPropria || origensPermitidas.has(origem);
    if (permitida) return callback(null, { origin: true });
    return callback(new ErroApp(`Origem não autorizada pelo CORS: ${origem}. Inclua-a em FRONTEND_ORIGIN no backend/.env.`, 403));
  })
);

app.use(express.json({ limit: '50kb' }));

// Rotas da API
app.use('/api', rotas);

// Opcional: o backend serve a pasta frontend/ (http://localhost:3000/login.html).
// Assim o projeto roda com um único comando, sem servidor estático separado.
// Na Vercel não é necessário: ela mesma serve a pasta frontend/ (vercel.json).
if (env.SERVIR_FRONTEND && !env.SERVERLESS) {
  app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));
}

// Rota não encontrada (depois de tudo)
app.use((req, res) => falha(res, `Rota não encontrada: ${req.method} ${req.originalUrl}`, 404));

// Tratamento centralizado de erros (sempre o último)
app.use(errorHandler);

module.exports = app;

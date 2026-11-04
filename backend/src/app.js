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

// Cabeçalhos de segurança. A CSP permite scripts próprios + Chart.js do cdnjs.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://cdnjs.cloudflare.com'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// CORS: só as origens listadas em FRONTEND_ORIGIN (mais a própria origem do
// backend, quando ele serve o frontend) podem chamar a API a partir do
// navegador. Requisições sem origem (Postman, Thunder Client, testes) passam.
const origensPermitidas = new Set([...env.FRONTEND_ORIGIN, `http://localhost:${env.PORT}`, `http://127.0.0.1:${env.PORT}`]);
app.use(
  cors({
    origin(origem, callback) {
      if (!origem || origensPermitidas.has(origem)) return callback(null, true);
      return callback(new ErroApp(`Origem não autorizada pelo CORS: ${origem}. Inclua-a em FRONTEND_ORIGIN no backend/.env.`, 403));
    },
  })
);

app.use(express.json({ limit: '50kb' }));

// Rotas da API
app.use('/api', rotas);

// Opcional: o backend serve a pasta frontend/ (http://localhost:3000/login.html).
// Assim o projeto roda com um único comando, sem servidor estático separado.
if (env.SERVIR_FRONTEND) {
  app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));
}

// Rota não encontrada (depois de tudo)
app.use((req, res) => falha(res, `Rota não encontrada: ${req.method} ${req.originalUrl}`, 404));

// Tratamento centralizado de erros (sempre o último)
app.use(errorHandler);

module.exports = app;

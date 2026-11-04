// -----------------------------------------------------------------------------
// Mapa de rotas da API (todas sob /api).
// /auth é público (register/login); o restante exige token JWT.
// -----------------------------------------------------------------------------
const { Router } = require('express');
const autenticar = require('../middlewares/auth');
const { sucesso } = require('../utils/http');

const router = Router();

// Verificação rápida de que a API está no ar (usada por testes e monitoramento).
router.get('/health', (req, res) => sucesso(res, { status: 'ok', horario: new Date().toISOString() }));

router.use('/auth', require('./authRoutes'));

// Rotas privadas: o middleware `autenticar` roda antes de cada uma.
// (Aplicado por rota, e não com router.use, para que /api/qualquer-coisa
// inexistente continue devolvendo 404 em vez de 401.)
router.use('/categorias', autenticar, require('./categoriaRoutes'));
router.use('/movimentacoes', autenticar, require('./movimentacaoRoutes'));
router.use('/dashboard', autenticar, require('./dashboardRoutes'));
router.use('/assistente', autenticar, require('./assistenteRoutes'));

module.exports = router;

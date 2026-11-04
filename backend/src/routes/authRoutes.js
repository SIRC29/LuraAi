const { Router } = require('express');
const authController = require('../controllers/authController');
const autenticar = require('../middlewares/auth');
const { limitadorAutenticacao } = require('../middlewares/rateLimit');

const router = Router();

router.post('/register', limitadorAutenticacao, authController.registrar);
router.post('/login', limitadorAutenticacao, authController.entrar);
router.get('/me', autenticar, authController.eu);

module.exports = router;

const { Router } = require('express');
const assistenteController = require('../controllers/assistenteController');
const { limitadorAssistente } = require('../middlewares/rateLimit');

const router = Router();

router.post('/perguntar', limitadorAssistente, assistenteController.perguntar);

module.exports = router;

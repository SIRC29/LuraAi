const { Router } = require('express');
const movimentacaoController = require('../controllers/movimentacaoController');

const router = Router();

router.get('/', movimentacaoController.listar);
router.post('/', movimentacaoController.criar);
router.get('/:id', movimentacaoController.buscar);
router.put('/:id', movimentacaoController.atualizar);
router.delete('/:id', movimentacaoController.excluir);

module.exports = router;

const router=require('express').Router(); const c=require('../controllers/movimentacaoController');
router.get('/',c.listar); router.post('/',c.criar); router.get('/:id',c.buscar); router.put('/:id',c.atualizar); router.delete('/:id',c.excluir);
module.exports=router;

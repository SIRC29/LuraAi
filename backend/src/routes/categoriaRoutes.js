const router=require('express').Router(); const c=require('../controllers/categoriaController');
router.get('/',c.listar); router.post('/',c.criar); router.put('/:id',c.atualizar); router.delete('/:id',c.excluir);
module.exports=router;

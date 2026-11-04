const service = require('../services/categoriaService');
const { success, fail } = require('../utils/http');
exports.listar = async (req,res,next) => { try { return success(res, await service.listar(req.user.id)); } catch(e){next(e);} };
exports.criar = async (req,res,next) => {
  try {
    const { nome,tipo } = req.body;
    if (!nome?.trim() || !['receita','despesa'].includes(tipo)) return fail(res,'Nome e tipo válido são obrigatórios.');
    return success(res,await service.criar(req.user.id,{nome,tipo}),'Categoria criada.',201);
  } catch(e){next(e);}
};
exports.atualizar = async (req,res,next) => {
  try {
    const {nome,tipo}=req.body;
    if (!nome?.trim() || !['receita','despesa'].includes(tipo)) return fail(res,'Nome e tipo válido são obrigatórios.');
    const item=await service.atualizar(req.user.id,req.params.id,{nome,tipo});
    return item ? success(res,item) : fail(res,'Categoria não encontrada.',404);
  } catch(e){next(e);}
};
exports.excluir = async (req,res,next) => {
  try { const n=await service.excluir(req.user.id,req.params.id); return n ? success(res,null,'Categoria excluída.') : fail(res,'Categoria não encontrada.',404); } catch(e){next(e);}
};

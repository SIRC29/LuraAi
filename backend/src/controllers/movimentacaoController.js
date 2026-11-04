const service = require('../services/movimentacaoService');
const { success, fail } = require('../utils/http');
function validar(d) {
  return ['receita','despesa'].includes(d.tipo) && d.categoria_id && d.descricao?.trim() &&
    Number.isFinite(Number(d.valor)) && Number(d.valor)>0 && /^\d{4}-\d{2}-\d{2}$/.test(d.data || '');
}
exports.listar = async (req,res,next) => { try { return success(res,await service.listar(req.user.id,req.query)); } catch(e){next(e);} };
exports.buscar = async (req,res,next) => { try { const item=await service.buscar(req.user.id,req.params.id); return item?success(res,item):fail(res,'Movimentação não encontrada.',404); } catch(e){next(e);} };
exports.criar = async (req,res,next) => {
  try { if(!validar(req.body)) return fail(res,'Informe tipo, categoria, descrição, valor maior que zero e data válida.');
    const item=await service.criar(req.user.id,req.body); return item?success(res,item,'Movimentação criada.',201):fail(res,'Categoria inválida para este tipo de movimentação.',422);
  } catch(e){next(e);}
};
exports.atualizar = async (req,res,next) => {
  try { if(!validar(req.body)) return fail(res,'Informe tipo, categoria, descrição, valor maior que zero e data válida.');
    const item=await service.atualizar(req.user.id,req.params.id,req.body); return item?success(res,item,'Movimentação atualizada.'):fail(res,'Movimentação ou categoria não encontrada.',404);
  } catch(e){next(e);}
};
exports.excluir = async (req,res,next) => { try { const n=await service.excluir(req.user.id,req.params.id); return n?success(res,null,'Movimentação excluída.'):fail(res,'Movimentação não encontrada.',404); } catch(e){next(e);} };

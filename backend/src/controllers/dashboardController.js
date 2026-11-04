const service=require('../services/dashboardService');
const {success,fail}=require('../utils/http');
exports.obter=async(req,res,next)=>{
  try {
    const {inicio,fim}=req.query;
    if((inicio&&!/^\d{4}-\d{2}-\d{2}$/.test(inicio))||(fim&&!/^\d{4}-\d{2}-\d{2}$/.test(fim))||(inicio&&fim&&inicio>fim))
      return fail(res,'Período inválido.');
    return success(res,await service.obter(req.user.id,{inicio,fim}));
  } catch(e){next(e);}
};

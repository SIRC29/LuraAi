const service=require('../services/assistenteService');
const {success,fail}=require('../utils/http');
exports.perguntar=async(req,res,next)=>{
  try{
    const pergunta=req.body.pergunta?.trim();
    if(!pergunta||pergunta.length>1500)return fail(res,'Digite uma pergunta de até 1500 caracteres.');
    return success(res,await service.perguntar(req.user.id,pergunta));
  }catch(e){next(e);}
};

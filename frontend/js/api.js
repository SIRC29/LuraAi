const API_URL = window.LUCRAI_CONFIG.API_URL;
function token(){ return localStorage.getItem('lucrai_token'); }
async function api(path, options={}) {
  const headers={'Content-Type':'application/json',...(options.headers||{})};
  if(token()) headers.Authorization=`Bearer ${token()}`;
  let response;
  try { response=await fetch(`${API_URL}${path}`,{...options,headers}); }
  catch { throw new Error('Não foi possível conectar à API. Verifique se o backend está ativo.'); }
  const body=await response.json().catch(()=>({success:false,error:{message:'Resposta inválida do servidor.'}}));
  if(!response.ok||!body.success) throw new Error(body.error?.message||'Ocorreu um erro.');
  return body.data;
}

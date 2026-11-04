exigirLogin();
const chat=document.querySelector('#chat');
function adicionar(texto,classe){const div=document.createElement('div');div.className=`fala ${classe}`;div.textContent=texto;chat.appendChild(div);chat.scrollTop=chat.scrollHeight;}
document.querySelector('#form-chat').onsubmit=async e=>{
 e.preventDefault();const campo=document.querySelector('#pergunta'),pergunta=campo.value.trim();if(!pergunta)return;
 adicionar(pergunta,'usuario');campo.value='';const botao=e.submitter;botao.disabled=true;botao.textContent='Analisando...';
 try{const r=await api('/assistente/perguntar',{method:'POST',body:JSON.stringify({pergunta})});adicionar(r.resposta,'assistente');}
 catch(err){adicionar(err.message,'erro-chat');}
 finally{botao.disabled=false;botao.textContent='Enviar';}
};

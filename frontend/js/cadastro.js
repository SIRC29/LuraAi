document.querySelector('#form-cadastro')?.addEventListener('submit',async e=>{
 e.preventDefault();const msg=document.querySelector('#mensagem');
 if(senha.value!==confirmar.value)return mostrarMensagem(msg,'As senhas não coincidem.');
 try{await api('/auth/register',{method:'POST',body:JSON.stringify({nome:nome.value,email:email.value,senha:senha.value})});
 mostrarMensagem(msg,'Cadastro realizado! Você já pode entrar.','sucesso');setTimeout(()=>location.href='login.html',900);
 }catch(err){mostrarMensagem(msg,err.message);}
});

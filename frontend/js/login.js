document.querySelector('#form-login')?.addEventListener('submit',async e=>{
  e.preventDefault();const msg=document.querySelector('#mensagem');
  try{const data=await api('/auth/login',{method:'POST',body:JSON.stringify({email:email.value,senha:senha.value})});
    localStorage.setItem('lucrai_token',data.token);localStorage.setItem('lucr ai_usuario',JSON.stringify(data.usuario));location.href='index.html';
  }catch(err){mostrarMensagem(msg,err.message);}
});

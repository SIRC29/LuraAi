document.querySelectorAll('[data-usuario]').forEach(el=>el.textContent=JSON.parse(localStorage.getItem('lucr ai_usuario')||'{}').nome||'Usuário');
document.querySelectorAll('[data-sair]').forEach(el=>el.addEventListener('click',sair));

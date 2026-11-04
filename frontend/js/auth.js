function exigirLogin(){ if(!localStorage.getItem('lucrai_token')) location.href='login.html'; }
function sair(){ localStorage.removeItem('lucrai_token'); localStorage.removeItem('lucr ai_usuario'); location.href='login.html'; }
function usuarioSalvo(){ try{return JSON.parse(localStorage.getItem('lucr ai_usuario')||'{}')}catch{return {}} }

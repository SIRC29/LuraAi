function moeda(valor){return Number(valor||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});}
function mostrarMensagem(el,texto,tipo='erro'){ if(!el)return; el.textContent=texto; el.className=`mensagem ${tipo}`; }
function hoje(){return new Date().toISOString().slice(0,10);}
function intervalo(periodo){
  const fim=hoje(), d=new Date(`${fim}T12:00:00`);
  if(periodo==='mes'){return {inicio:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`,fim};}
  if(periodo==='30'){d.setDate(d.getDate()-29);return {inicio:d.toISOString().slice(0,10),fim};}
  if(periodo==='90'){d.setDate(d.getDate()-89);return {inicio:d.toISOString().slice(0,10),fim};}
  if(periodo==='ano')return {inicio:`${d.getFullYear()}-01-01`,fim};
  return {inicio:'',fim:''};
}

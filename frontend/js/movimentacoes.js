exigirLogin();
let categorias=[];
async function carregarCategorias(){
 categorias=await api('/categorias');
 const select=document.querySelector('#categoria');
 select.innerHTML='<option value="">Selecione</option>'+categorias.map(c=>`<option value="${c.id}" data-tipo="${c.tipo}">${c.nome} (${c.tipo})</option>`).join('');
}
async function carregarMovimentacoes(){
 const p=new URLSearchParams();
 ['tipo','categoria_id','inicio','fim'].forEach(k=>{const v=document.querySelector(`#f-${k}`)?.value;if(v)p.set(k,v);});
 const lista=await api(`/movimentacoes?${p}`);
 document.querySelector('#lista').innerHTML=lista.length?lista.map(m=>`<tr><td>${m.data.slice(0,10)}</td><td>${m.descricao}</td><td>${m.categoria}</td><td>${m.tipo}</td><td>${moeda(m.valor)}</td><td><button data-editar="${m.id}">Editar</button> <button class="perigo" data-excluir="${m.id}">Excluir</button></td></tr>`).join(''):'<tr><td colspan="6">Nenhuma movimentação encontrada.</td></tr>';
 document.querySelectorAll('[data-excluir]').forEach(b=>b.onclick=async()=>{if(confirm('Excluir esta movimentação?')){await api(`/movimentacoes/${b.dataset.excluir}`,{method:'DELETE'});carregarMovimentacoes();}});
 document.querySelectorAll('[data-editar]').forEach(b=>b.onclick=async()=>{const m=await api(`/movimentacoes/${b.dataset.editar}`);document.querySelector('#id').value=m.id;tipo.value=m.tipo;categoria.value=m.categoria_id;descricao.value=m.descricao;valor.value=m.valor;data.value=m.data.slice(0,10);});
}
document.querySelector('#tipo').addEventListener('change',()=>{[...categoria.options].forEach(o=>{if(o.value)o.hidden=o.dataset.tipo!==tipo.value;});});
document.querySelector('#form-mov').addEventListener('submit',async e=>{
 e.preventDefault();const id=document.querySelector('#id').value;
 const payload={tipo:tipo.value,categoria_id:categoria.value,descricao:descricao.value,valor:Number(valor.value),data:data.value};
 try{await api(id?`/movimentacoes/${id}`:'/movimentacoes',{method:id?'PUT':'POST',body:JSON.stringify(payload)});e.target.reset();document.querySelector('#id').value='';await carregarMovimentacoes();mostrarMensagem(document.querySelector('#mensagem'),'Movimentação salva.','sucesso');}
 catch(err){mostrarMensagem(document.querySelector('#mensagem'),err.message);}
});
document.querySelector('#filtrar').onclick=carregarMovimentacoes;
carregarCategorias().then(carregarMovimentacoes).catch(e=>mostrarMensagem(document.querySelector('#mensagem'),e.message));

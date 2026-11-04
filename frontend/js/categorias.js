exigirLogin();
async function carregar(){
 const dados=await api('/categorias');
 document.querySelector('#lista-categorias').innerHTML=dados.length?dados.map(c=>`<tr><td>${c.nome}</td><td>${c.tipo}</td><td><button data-edit="${c.id}" data-nome="${c.nome}" data-tipo="${c.tipo}">Editar</button> <button class="perigo" data-del="${c.id}">Excluir</button></td></tr>`).join(''):'<tr><td colspan="3">Nenhuma categoria cadastrada.</td></tr>';
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{id.value=b.dataset.edit;nome.value=b.dataset.nome;tipo.value=b.dataset.tipo;});
 document.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(confirm('Excluir categoria? Movimentações vinculadas impedem a exclusão.')){try{await api(`/categorias/${b.dataset.del}`,{method:'DELETE'});carregar();}catch(e){mostrarMensagem(mensagem,e.message);}}});
}
document.querySelector('#form-cat').onsubmit=async e=>{e.preventDefault();try{const payload={nome:nome.value,tipo:tipo.value};await api(id.value?`/categorias/${id.value}`:'/categorias',{method:id.value?'PUT':'POST',body:JSON.stringify(payload)});e.target.reset();id.value='';carregar();mostrarMensagem(mensagem,'Categoria salva.','sucesso');}catch(err){mostrarMensagem(mensagem,err.message);}};
carregar().catch(e=>mostrarMensagem(mensagem,e.message));

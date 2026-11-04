exigirLogin();
let graficoCategorias,graficoHistorico;
async function carregarDashboard(){
 const periodo=document.querySelector('#periodo').value;
 let filtros=intervalo(periodo);
 if(periodo==='personalizado'){filtros={inicio:document.querySelector('#inicio').value,fim:document.querySelector('#fim').value};}
 const qs=new URLSearchParams(Object.fromEntries(Object.entries(filtros).filter(([,v])=>v)));
 try{
  const d=await api(`/dashboard?${qs}`);
  document.querySelector('#receitas').textContent=moeda(d.totais.receitas);
  document.querySelector('#despesas').textContent=moeda(d.totais.despesas);
  document.querySelector('#resultado').textContent=moeda(d.totais.resultado);
  document.querySelector('#margem').textContent=d.totais.margem===null?'Não disponível':`${d.totais.margem.toFixed(1)}%`;
  document.querySelector('#resultado').className=d.totais.resultado<0?'negativo':'positivo';
  document.querySelector('#maior-categoria').textContent=d.despesasPorCategoria[0]?.nome||'Sem despesas';
  document.querySelector('#recentes').innerHTML=d.recentes.length?d.recentes.map(m=>`<tr><td>${escapeHtml(m.descricao)}</td><td>${escapeHtml(m.categoria)}</td><td>${m.tipo}</td><td>${moeda(m.valor)}</td><td>${new Date(`${m.data}T12:00:00`).toLocaleDateString('pt-BR')}</td></tr>`).join(''):'<tr><td colspan="5">Nenhuma movimentação neste período.</td></tr>';
  if(graficoCategorias)graficoCategorias.destroy();
  graficoCategorias=new Chart(document.querySelector('#grafico-categorias'),{type:'doughnut',data:{labels:d.despesasPorCategoria.map(x=>x.nome),datasets:[{data:d.despesasPorCategoria.map(x=>x.total)}]},options:{responsive:true,plugins:{legend:{position:'bottom'}}}});
  if(graficoHistorico)graficoHistorico.destroy();
  graficoHistorico=new Chart(document.querySelector('#grafico-historico'),{type:'bar',data:{labels:d.historico.map(x=>x.mes),datasets:[{label:'Receitas',data:d.historico.map(x=>x.receitas)},{label:'Despesas',data:d.historico.map(x=>x.despesas)}]},options:{responsive:true}});
 }catch(e){mostrarMensagem(document.querySelector('#mensagem'),e.message);}
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
document.querySelector('#periodo').addEventListener('change',e=>{document.querySelector('#personalizado').hidden=e.target.value!=='personalizado';if(e.target.value!=='personalizado')carregarDashboard();});
document.querySelector('#aplicar-periodo').addEventListener('click',carregarDashboard);
carregarDashboard();

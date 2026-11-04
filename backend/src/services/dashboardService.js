const db = require('../config/db');
exports.obter = async (userId,{inicio,fim}) => {
  const params=[userId]; let periodo='';
  if(inicio){params.push(inicio);periodo+=` AND data >= $${params.length}`;}
  if(fim){params.push(fim);periodo+=` AND data <= $${params.length}`;}
  const [totais,categorias,historico,recentes]=await Promise.all([
    db.query(`SELECT tipo,COALESCE(SUM(valor),0)::numeric AS total FROM movimentacoes WHERE usuario_id=$1${periodo} GROUP BY tipo`,params),
    db.query(`SELECT c.id,c.nome,m.tipo,SUM(m.valor)::numeric AS total FROM movimentacoes m JOIN categorias c ON c.id=m.categoria_id WHERE m.usuario_id=$1 AND m.tipo='despesa'${periodo} GROUP BY c.id,c.nome,m.tipo ORDER BY total DESC`,params),
    db.query(`SELECT TO_CHAR(DATE_TRUNC('month',data),'YYYY-MM') AS mes,
      SUM(CASE WHEN tipo='receita' THEN valor ELSE 0 END)::numeric AS receitas,
      SUM(CASE WHEN tipo='despesa' THEN valor ELSE 0 END)::numeric AS despesas
      FROM movimentacoes WHERE usuario_id=$1${periodo} GROUP BY DATE_TRUNC('month',data) ORDER BY DATE_TRUNC('month',data)`,params),
    db.query(`SELECT m.id,m.tipo,m.descricao,m.valor,m.data,c.nome AS categoria FROM movimentacoes m JOIN categorias c ON c.id=m.categoria_id WHERE m.usuario_id=$1${periodo} ORDER BY m.data DESC,m.criado_em DESC LIMIT 8`,params)
  ]);
  const receita=Number(totais.rows.find(x=>x.tipo==='receita')?.total || 0);
  const despesa=Number(totais.rows.find(x=>x.tipo==='despesa')?.total || 0);
  const resultado=receita-despesa;
  return { periodo:{inicio:inicio||null,fim:fim||null}, totais:{receitas:receita,despesas:despesa,resultado,margem:receita>0?(resultado/receita)*100:null},
    despesasPorCategoria:categorias.rows.map(x=>({...x,total:Number(x.total),percentual:despesa>0?Number(x.total)/despesa*100:null})),
    historico:historico.rows.map(x=>({...x,receitas:Number(x.receitas),despesas:Number(x.despesas)})),
    recentes:recentes.rows.map(x=>({...x,valor:Number(x.valor)})) };
};

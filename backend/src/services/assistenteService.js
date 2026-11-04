const dashboard = require('./dashboardService');
const db = require('../config/db');

exports.perguntar = async (userId, pergunta) => {
  if (!process.env.AI_API_KEY || !process.env.AI_MODEL) {
    const e=new Error('Assistente indisponível: configure AI_API_KEY e AI_MODEL no backend.'); e.status=503; throw e;
  }
  const [financeiro,movs]=await Promise.all([
    dashboard.obter(userId,{}),
    db.query(`SELECT c.nome AS categoria,m.tipo,SUM(m.valor)::numeric AS total
      FROM movimentacoes m JOIN categorias c ON c.id=m.categoria_id
      WHERE m.usuario_id=$1 AND m.data >= CURRENT_DATE - INTERVAL '90 days'
      GROUP BY c.nome,m.tipo ORDER BY total DESC`,[userId])
  ]);
  const contexto={periodo:'indicadores totais cadastrados',dashboard:financeiro,
    agrupamentoUltimos90Dias:movs.rows.map(x=>({...x,total:Number(x.total)}))};
  const response=await fetch(`${(process.env.AI_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'')}/chat/completions`,{
    method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${process.env.AI_API_KEY}`},
    body:JSON.stringify({model:process.env.AI_MODEL,temperature:0.2,messages:[
      {role:'system',content:'Você é o assistente LucrAI. Analise somente o contexto financeiro JSON fornecido. Não invente números. Diferencie fatos de sugestões, explique o período e avise quando faltarem dados. Não execute operações financeiras. Responda em português claro.'},
      {role:'user',content:`Contexto financeiro (JSON): ${JSON.stringify(contexto)}\n\nPergunta: ${pergunta}`}
    ]})
  });
  if(!response.ok){const e=new Error('O serviço de IA não respondeu corretamente. Tente novamente mais tarde.');e.status=502;throw e;}
  const data=await response.json();
  const resposta=data.choices?.[0]?.message?.content;
  if(!resposta) {const e=new Error('A IA retornou uma resposta vazia.');e.status=502;throw e;}
  return {resposta,contextoUtilizado:{periodo:contexto.periodo,totais:financeiro.totais}};
};

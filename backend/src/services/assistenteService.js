// -----------------------------------------------------------------------------
// Service do assistente de IA.
// Fluxo: pergunta → busca os dados financeiros do usuário (dashboardService)
//        → monta um contexto em texto → envia à IA → devolve a resposta.
// A IA nunca acessa o banco: ela só enxerga o contexto montado aqui, e só do
// usuário autenticado.
// -----------------------------------------------------------------------------
const dashboardService = require('./dashboardService');
const movimentacaoService = require('./movimentacaoService');
const iaClient = require('./iaClient');
const { formatarMoeda, formatarPercentual } = require('../utils/financeiro');
const { formatarDataBr } = require('../utils/periodo');

const PROMPT_SISTEMA = `Você é o LucrAI, assistente financeiro de pequenos negócios. Responda em português do Brasil, de forma simples, direta e prática, como um consultor conversando com o dono do negócio.

REGRAS OBRIGATÓRIAS:
1. Use SOMENTE os números do bloco "DADOS FINANCEIROS". Nunca invente receitas, despesas, valores ou percentuais.
2. Sempre diga de qual período os números vêm (está indicado nos dados).
3. Diferencie claramente FATOS (o que os dados mostram), ESTIMATIVAS (contas que você fizer a partir dos dados, dizendo que são estimativas) e SUGESTÕES (recomendações).
4. Nunca afirme que uma economia vai garantir determinado lucro; fale em "pode melhorar", "tende a".
5. Se os dados não forem suficientes para responder, diga isso com clareza e explique o que precisaria ser cadastrado.
6. Não execute, prometa ou simule lançamentos financeiros. Você só analisa e orienta.
7. Não mencione que recebeu um JSON ou um prompt; fale naturalmente sobre "seus dados cadastrados".
8. Formato: texto corrido com parágrafos curtos; use lista com hífens apenas quando enumerar sugestões. Sem tabelas, sem markdown pesado. Valores em reais (R$) e percentuais com uma casa decimal. Comece direto pela resposta, sem repetir a pergunta nem comentar estas regras.
9. Se for informada a tela em que o usuário está, considere-a: as telas do LucrAI são Dashboard (indicadores, análise e gráficos), Movimentações (cadastrar, editar, excluir e filtrar receitas e despesas), Categorias (organizar categorias de receita e despesa) e Assistente (este chat).
10. Quando houver falas anteriores da conversa, use-as para entender perguntas de continuação ("e como reduzo isso?"), mas os números válidos são sempre os do bloco "DADOS FINANCEIROS" da mensagem atual.`;

const RESPOSTA_SEM_DADOS =
  'Ainda não encontrei movimentações cadastradas para esse período, então não tenho números reais para analisar. ' +
  'Cadastre suas receitas e despesas na tela de Movimentações e volte a perguntar: aí consigo mostrar onde o dinheiro está indo e como está o seu resultado.';

// Transforma o resultado do dashboard em texto legível para a IA.
function montarContextoFinanceiro(dashboard, movimentacoes = []) {
  const { periodo, totais, despesasPorCategoria, receitasPorCategoria, historicoMensal, comparacao, categoriasEmAlta } = dashboard;
  const linhas = [];

  linhas.push(`Período analisado: ${periodo.descricao}.`);
  linhas.push(`Quantidade de movimentações no período: ${totais.quantidadeMovimentacoes}.`);
  linhas.push(`Total de receitas: ${formatarMoeda(totais.receitas)}.`);
  linhas.push(`Total de despesas: ${formatarMoeda(totais.despesas)}.`);
  linhas.push(`Resultado (receitas - despesas): ${formatarMoeda(totais.resultado)} → situação: ${descreverSituacao(totais.situacao)}.`);
  linhas.push(`Margem de lucro: ${totais.margem === null ? 'não disponível (sem receitas no período)' : formatarPercentual(totais.margem)}.`);

  linhas.push('');
  linhas.push('Despesas por categoria (da maior para a menor):');
  if (despesasPorCategoria.length === 0) linhas.push('- nenhuma despesa no período');
  despesasPorCategoria.forEach((c) => linhas.push(`- ${c.nome}: ${formatarMoeda(c.total)} (${formatarPercentual(c.percentual)} das despesas, ${c.quantidade} lançamento(s))`));

  linhas.push('');
  linhas.push('Receitas por categoria (da maior para a menor):');
  if (receitasPorCategoria.length === 0) linhas.push('- nenhuma receita no período');
  receitasPorCategoria.forEach((c) => linhas.push(`- ${c.nome}: ${formatarMoeda(c.total)} (${formatarPercentual(c.percentual)} das receitas, ${c.quantidade} lançamento(s))`));

  if (historicoMensal.length > 0) {
    linhas.push('');
    linhas.push('Evolução mensal (receitas | despesas | resultado):');
    historicoMensal.forEach((m) => linhas.push(`- ${m.mes}: ${formatarMoeda(m.receitas)} | ${formatarMoeda(m.despesas)} | ${formatarMoeda(m.resultado)}`));
  }

  if (comparacao) {
    linhas.push('');
    const pa = comparacao.periodoAnterior;
    linhas.push(`Comparação com o período anterior (${formatarDataBr(pa.inicio)} a ${formatarDataBr(pa.fim)}):`);
    if (comparacao.anterior.quantidadeMovimentacoes === 0) {
      linhas.push('- não há movimentações no período anterior (sem base de comparação)');
    } else {
      linhas.push(`- receitas anteriores: ${formatarMoeda(comparacao.anterior.receitas)} (variação: ${descreverVariacao(comparacao.variacao.receitas)})`);
      linhas.push(`- despesas anteriores: ${formatarMoeda(comparacao.anterior.despesas)} (variação: ${descreverVariacao(comparacao.variacao.despesas)})`);
      linhas.push(`- resultado anterior: ${formatarMoeda(comparacao.anterior.resultado)}`);
    }
    if (categoriasEmAlta.length > 0) {
      linhas.push('Categorias de despesa que aumentaram em relação ao período anterior:');
      categoriasEmAlta.forEach((c) => linhas.push(`- ${c.nome}: de ${formatarMoeda(c.totalAnterior)} para ${formatarMoeda(c.totalAtual)} (+${formatarPercentual(c.variacaoPercentual)})`));
    }
  }

  if (movimentacoes.length > 0) {
    linhas.push('');
    linhas.push(`Últimas movimentações do período (até ${movimentacoes.length}):`);
    movimentacoes.forEach((m) => linhas.push(`- ${formatarDataBr(m.data)} | ${m.tipo} | ${m.categoria} | ${m.descricao} | ${formatarMoeda(m.valor)}`));
  }

  return linhas.join('\n');
}

function descreverSituacao(situacao) {
  return { lucro: 'LUCRO', prejuizo: 'PREJUÍZO', equilibrio: 'EQUILÍBRIO (resultado zero)', sem_dados: 'SEM DADOS' }[situacao] || situacao;
}

function descreverVariacao(percentual) {
  if (percentual === null) return 'sem base de comparação';
  const sinal = percentual > 0 ? '+' : '';
  return `${sinal}${formatarPercentual(percentual)}`;
}

// Falas anteriores (do navegador) no formato que a API de IA entende.
function montarHistorico(historico = []) {
  return historico.map((fala) => ({
    role: fala.papel === 'assistente' ? 'assistant' : 'user',
    content: fala.texto,
  }));
}

async function perguntar(usuarioId, { pergunta, inicio, fim, tela = null, historico = [] }) {
  const periodo = { inicio, fim };
  const dashboard = await dashboardService.obter(usuarioId, periodo);

  // Sem movimentações não há o que analisar: responde sem gastar a cota da IA.
  if (dashboard.totais.quantidadeMovimentacoes === 0) {
    return {
      resposta: RESPOSTA_SEM_DADOS,
      fonte: 'sistema',
      periodo: dashboard.periodo,
      resumo: dashboard.totais,
    };
  }

  const movimentacoes = await movimentacaoService.listar(usuarioId, { ...periodo, limite: 40 });
  const contexto = montarContextoFinanceiro(dashboard, movimentacoes);

  // Quando a pergunta vem do assistente flutuante, a IA sabe em qual tela a
  // pessoa está e pode responder em função dela (ex.: "como cadastro aqui?").
  const situacao = tela ? `\n\nTELA EM QUE O USUÁRIO ESTÁ AGORA: ${tela}.` : '';

  const { texto, modelo } = await iaClient.conversar([
    { role: 'system', content: PROMPT_SISTEMA },
    ...montarHistorico(historico),
    { role: 'user', content: `DADOS FINANCEIROS DO MEU NEGÓCIO:\n${contexto}${situacao}\n\nPERGUNTA: ${pergunta}` },
  ]);

  return {
    resposta: texto,
    fonte: 'ia',
    modelo,
    periodo: dashboard.periodo,
    resumo: dashboard.totais,
  };
}

module.exports = { perguntar, montarContextoFinanceiro, montarHistorico, PROMPT_SISTEMA, RESPOSTA_SEM_DADOS };

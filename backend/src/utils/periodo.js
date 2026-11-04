// -----------------------------------------------------------------------------
// Funções de período (datas no formato 'YYYY-MM-DD').
// Todas as contas usam UTC de propósito: assim um "dia" nunca muda de tamanho
// por causa de fuso horário ou horário de verão.
// -----------------------------------------------------------------------------
function paraData(iso) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia));
}

function paraIso(data) {
  return data.toISOString().slice(0, 10);
}

function somarDias(iso, quantidade) {
  const data = paraData(iso);
  data.setUTCDate(data.getUTCDate() + quantidade);
  return paraIso(data);
}

// Quantidade de dias do intervalo, contando inicio e fim (01 a 31 = 31 dias).
function diasEntre(inicio, fim) {
  const diferenca = paraData(fim).getTime() - paraData(inicio).getTime();
  return Math.round(diferenca / 86400000) + 1;
}

// Período imediatamente anterior, com a mesma quantidade de dias.
// Ex.: 2026-10-01..2026-10-31 (31 dias) → 2026-08-31..2026-09-30.
// Sem inicio e fim (todo o histórico) não existe "anterior": devolve null.
function periodoAnterior({ inicio, fim }) {
  if (!inicio || !fim) return null;
  const dias = diasEntre(inicio, fim);
  const fimAnterior = somarDias(inicio, -1);
  const inicioAnterior = somarDias(fimAnterior, -(dias - 1));
  return { inicio: inicioAnterior, fim: fimAnterior };
}

function formatarDataBr(iso) {
  if (!iso) return '';
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

// Texto usado nas análises e no contexto da IA.
function descreverPeriodo({ inicio, fim }) {
  if (inicio && fim) return `de ${formatarDataBr(inicio)} a ${formatarDataBr(fim)}`;
  if (inicio) return `a partir de ${formatarDataBr(inicio)}`;
  if (fim) return `até ${formatarDataBr(fim)}`;
  return 'todo o histórico cadastrado';
}

module.exports = { paraData, paraIso, somarDias, diasEntre, periodoAnterior, formatarDataBr, descreverPeriodo };

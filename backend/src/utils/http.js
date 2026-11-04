// -----------------------------------------------------------------------------
// Padrão de resposta JSON da API (usado por todos os controllers).
//   Sucesso: { success: true,  data, message }
//   Erro:    { success: false, error: { message, detalhes? } }
// -----------------------------------------------------------------------------
function sucesso(res, data = null, message = 'Operação realizada com sucesso', status = 200) {
  return res.status(status).json({ success: true, data, message });
}

function falha(res, message, status = 400, detalhes = undefined) {
  const error = { message };
  if (Array.isArray(detalhes) && detalhes.length > 0) error.detalhes = detalhes;
  return res.status(status).json({ success: false, error });
}

module.exports = { sucesso, falha };

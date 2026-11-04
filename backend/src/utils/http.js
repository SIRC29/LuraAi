function success(res, data, message = 'Operação realizada com sucesso', status = 200) {
  return res.status(status).json({ success: true, data, message });
}
function fail(res, message, status = 400) {
  return res.status(status).json({ success: false, error: { message } });
}
module.exports = { success, fail };

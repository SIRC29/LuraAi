module.exports = (err, req, res, next) => {
  console.error(err);
  const status = Number.isInteger(err.status) ? err.status : 500;
  res.status(status).json({ success: false, error: { message: status === 500 ? 'Erro interno do servidor.' : err.message } });
};

const { validationResult } = require('express-validator');

function validarCampos(req, res, next) {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Error de validación en los datos enviados',
      errores: errores.array().map((e) => ({
        campo: e.path,
        mensaje: e.msg
      }))
    });
  }
  next();
}

module.exports = { validarCampos };
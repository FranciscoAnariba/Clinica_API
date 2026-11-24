function manejadorErrores(err, req, res, next) {
  console.error('[ERROR]:', err);

  // Error de clave duplicada en MySQL
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      ok: false,
      mensaje: 'Ya existe un registro con ese valor único (correo, DNI o número de colegiado)'
    });
  }

  // Error de restricción de llave foránea (ON DELETE RESTRICT o FK inexistente)
  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({
      ok: false,
      mensaje: 'No se puede eliminar el registro porque tiene datos asociados en otra tabla'
    });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      ok: false,
      mensaje: 'El ID relacionado (llave foránea) no existe'
    });
  }

  const status = err.status || 500;
  res.status(status).json({
    ok: false,
    mensaje: err.message || 'Error interno del servidor'
  });
}

module.exports = manejadorErrores;
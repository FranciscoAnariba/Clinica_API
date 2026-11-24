const pool = require('../config/db');

async function listarEspecialidades(req, res, next) {
  try {
    const pagina = Math.max(1, parseInt(req.query.pagina) || 1);
    const limite = Math.min(50, Math.max(1, parseInt(req.query.limite) || 10));
    const offset = (pagina - 1) * limite;
    const busqueda = req.query.busqueda ? `%${req.query.busqueda}%` : '%';

    const ordenCampos = ['id', 'nombre'];
    const ordenarPor = ordenCampos.includes(req.query.ordenarPor) ? req.query.ordenarPor : 'id';
    const direccion = req.query.direccion?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const [[{ total }]] = await pool.query(
      'SELECT COUNT(*) AS total FROM especialidades WHERE nombre LIKE ?',
      [busqueda]
    );

    const [rows] = await pool.query(
      `SELECT id, nombre, descripcion FROM especialidades
       WHERE nombre LIKE ?
       ORDER BY ${ordenarPor} ${direccion}
       LIMIT ? OFFSET ?`,
      [busqueda, limite, offset]
    );

    res.json({
      ok: true,
      paginacion: {
        pagina,
        limite,
        total,
        totalPaginas: Math.ceil(total / limite)
      },
      datos: rows
    });
  } catch (error) {
    next(error);
  }
}

async function obtenerEspecialidad(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, nombre, descripcion FROM especialidades WHERE id = ?',
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Especialidad no encontrada' });
    }
    res.json({ ok: true, datos: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function crearEspecialidad(req, res, next) {
  try {
    const { nombre, descripcion } = req.body;
    const [resultado] = await pool.query(
      'INSERT INTO especialidades (nombre, descripcion) VALUES (?, ?)',
      [nombre, descripcion || null]
    );
    res.status(201).json({
      ok: true,
      mensaje: 'Especialidad creada exitosamente',
      datos: { id: resultado.insertId, nombre, descripcion: descripcion || null }
    });
  } catch (error) {
    next(error);
  }
}

async function actualizarEspecialidad(req, res, next) {
  try {
    const { nombre, descripcion } = req.body;
    const [resultado] = await pool.query(
      'UPDATE especialidades SET nombre = ?, descripcion = ? WHERE id = ?',
      [nombre, descripcion || null, req.params.id]
    );
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Especialidad no encontrada' });
    }
    res.json({
      ok: true,
      mensaje: 'Especialidad actualizada',
      datos: { id: Number(req.params.id), nombre, descripcion: descripcion || null }
    });
  } catch (error) {
    next(error);
  }
}

async function eliminarEspecialidad(req, res, next) {
  try {
    const [resultado] = await pool.query('DELETE FROM especialidades WHERE id = ?', [
      req.params.id
    ]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Especialidad no encontrada' });
    }
    res.json({ ok: true, mensaje: 'Especialidad eliminada correctamente' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listarEspecialidades,
  obtenerEspecialidad,
  crearEspecialidad,
  actualizarEspecialidad,
  eliminarEspecialidad
};
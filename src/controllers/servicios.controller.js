const pool = require('../config/db');

async function listarServicios(req, res, next) {
  try {
    const pagina = Math.max(1, parseInt(req.query.pagina) || 1);
    const limite = Math.min(50, Math.max(1, parseInt(req.query.limite) || 10));
    const offset = (pagina - 1) * limite;
    const busqueda = req.query.busqueda ? `%${req.query.busqueda}%` : '%';

    const [[{ total }]] = await pool.query(
      'SELECT COUNT(*) AS total FROM servicios WHERE nombre LIKE ?',
      [busqueda]
    );

    const [rows] = await pool.query(
      'SELECT id, nombre, precio FROM servicios WHERE nombre LIKE ? ORDER BY id ASC LIMIT ? OFFSET ?',
      [busqueda, limite, offset]
    );

    res.json({
      ok: true,
      paginacion: { pagina, limite, total, totalPaginas: Math.ceil(total / limite) },
      datos: rows
    });
  } catch (error) {
    next(error);
  }
}

async function obtenerServicio(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT id, nombre, precio FROM servicios WHERE id = ?', [
      req.params.id
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Servicio no encontrado' });
    }
    res.json({ ok: true, datos: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function crearServicio(req, res, next) {
  try {
    const { nombre, precio } = req.body;
    const [resultado] = await pool.query(
      'INSERT INTO servicios (nombre, precio) VALUES (?, ?)',
      [nombre, precio]
    );
    res.status(201).json({
      ok: true,
      mensaje: 'Servicio médico creado exitosamente',
      datos: { id: resultado.insertId, nombre, precio: Number(precio) }
    });
  } catch (error) {
    next(error);
  }
}

async function actualizarServicio(req, res, next) {
  try {
    const { nombre, precio } = req.body;
    const [resultado] = await pool.query(
      'UPDATE servicios SET nombre = ?, precio = ? WHERE id = ?',
      [nombre, precio, req.params.id]
    );
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Servicio no encontrado' });
    }
    res.json({
      ok: true,
      mensaje: 'Servicio médico actualizado',
      datos: { id: Number(req.params.id), nombre, precio: Number(precio) }
    });
  } catch (error) {
    next(error);
  }
}

async function eliminarServicio(req, res, next) {
  try {
    const [resultado] = await pool.query('DELETE FROM servicios WHERE id = ?', [req.params.id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Servicio no encontrado' });
    }
    res.json({ ok: true, mensaje: 'Servicio médico eliminado' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listarServicios,
  obtenerServicio,
  crearServicio,
  actualizarServicio,
  eliminarServicio
};
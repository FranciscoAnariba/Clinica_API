const pool = require('../config/db');

async function listarPacientes(req, res, next) {
  try {
    const pagina = Math.max(1, parseInt(req.query.pagina) || 1);
    const limite = Math.min(50, Math.max(1, parseInt(req.query.limite) || 10));
    const offset = (pagina - 1) * limite;
    const busqueda = req.query.busqueda ? `%${req.query.busqueda}%` : '%';

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM pacientes
       WHERE nombre LIKE ? OR apellido LIKE ? OR identificacion LIKE ?`,
      [busqueda, busqueda, busqueda]
    );

    const [rows] = await pool.query(
      `SELECT id, identificacion, nombre, apellido, fecha_nacimiento, correo, telefono, creado_en
       FROM pacientes
       WHERE nombre LIKE ? OR apellido LIKE ? OR identificacion LIKE ?
       ORDER BY id DESC
       LIMIT ? OFFSET ?`,
      [busqueda, busqueda, busqueda, limite, offset]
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

async function obtenerPaciente(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, identificacion, nombre, apellido, fecha_nacimiento, correo, telefono, creado_en FROM pacientes WHERE id = ?',
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Paciente no encontrado' });
    }
    res.json({ ok: true, datos: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function crearPaciente(req, res, next) {
  try {
    const { identificacion, nombre, apellido, fecha_nacimiento, correo, telefono } = req.body;
    const [resultado] = await pool.query(
      `INSERT INTO pacientes (identificacion, nombre, apellido, fecha_nacimiento, correo, telefono)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [identificacion, nombre, apellido, fecha_nacimiento, correo, telefono]
    );

    res.status(201).json({
      ok: true,
      mensaje: 'Paciente registrado exitosamente',
      datos: {
        id: resultado.insertId,
        identificacion,
        nombre,
        apellido,
        fecha_nacimiento,
        correo,
        telefono
      }
    });
  } catch (error) {
    next(error);
  }
}

async function actualizarPaciente(req, res, next) {
  try {
    const { identificacion, nombre, apellido, fecha_nacimiento, correo, telefono } = req.body;
    const [resultado] = await pool.query(
      `UPDATE pacientes
       SET identificacion = ?, nombre = ?, apellido = ?, fecha_nacimiento = ?, correo = ?, telefono = ?
       WHERE id = ?`,
      [identificacion, nombre, apellido, fecha_nacimiento, correo, telefono, req.params.id]
    );

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Paciente no encontrado' });
    }

    res.json({
      ok: true,
      mensaje: 'Datos del paciente actualizados',
      datos: {
        id: Number(req.params.id),
        identificacion,
        nombre,
        apellido,
        fecha_nacimiento,
        correo,
        telefono
      }
    });
  } catch (error) {
    next(error);
  }
}

async function eliminarPaciente(req, res, next) {
  try {
    const [resultado] = await pool.query('DELETE FROM pacientes WHERE id = ?', [req.params.id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Paciente no encontrado' });
    }
    res.json({ ok: true, mensaje: 'Paciente eliminado correctamente' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listarPacientes,
  obtenerPaciente,
  crearPaciente,
  actualizarPaciente,
  eliminarPaciente
};
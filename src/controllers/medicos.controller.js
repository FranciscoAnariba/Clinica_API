const pool = require('../config/db');

async function listarMedicos(req, res, next) {
  try {
    const pagina = Math.max(1, parseInt(req.query.pagina) || 1);
    const limite = Math.min(50, Math.max(1, parseInt(req.query.limite) || 10));
    const offset = (pagina - 1) * limite;

    const condiciones = [];
    const parametros = [];

    if (req.query.especialidad_id) {
      condiciones.push('m.especialidad_id = ?');
      parametros.push(req.query.especialidad_id);
    }

    if (req.query.estado && ['activo', 'inactivo'].includes(req.query.estado)) {
      condiciones.push('m.estado = ?');
      parametros.push(req.query.estado);
    }

    if (req.query.busqueda) {
      condiciones.push('(m.nombre LIKE ? OR m.apellido LIKE ? OR m.numero_colegiado LIKE ?)');
      const b = `%${req.query.busqueda}%`;
      parametros.push(b, b, b);
    }

    const whereClause = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

    const ordenPermitido = {
      id: 'm.id',
      nombre: 'm.nombre',
      apellido: 'm.apellido',
      especialidad: 'e.nombre'
    };
    const ordenarPor = ordenPermitido[req.query.ordenarPor] || 'm.id';
    const direccion = req.query.direccion?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM medicos m ${whereClause}`,
      parametros
    );

    const [rows] = await pool.query(
      `SELECT m.id, m.nombre, m.apellido, m.numero_colegiado, m.correo, m.telefono, m.estado,
              m.especialidad_id, e.nombre AS especialidad, m.creado_en
       FROM medicos m
       INNER JOIN especialidades e ON m.especialidad_id = e.id
       ${whereClause}
       ORDER BY ${ordenarPor} ${direccion}
       LIMIT ? OFFSET ?`,
      [...parametros, limite, offset]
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

async function obtenerMedico(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT m.id, m.nombre, m.apellido, m.numero_colegiado, m.correo, m.telefono, m.estado,
              m.especialidad_id, e.nombre AS especialidad, m.creado_en
       FROM medicos m
       INNER JOIN especialidades e ON m.especialidad_id = e.id
       WHERE m.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Médico no encontrado' });
    }
    res.json({ ok: true, datos: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function crearMedico(req, res, next) {
  try {
    const { especialidad_id, nombre, apellido, numero_colegiado, correo, telefono } = req.body;

    const [resultado] = await pool.query(
      `INSERT INTO medicos (especialidad_id, nombre, apellido, numero_colegiado, correo, telefono, estado)
       VALUES (?, ?, ?, ?, ?, ?, 'activo')`,
      [especialidad_id, nombre, apellido, numero_colegiado, correo, telefono]
    );

    res.status(201).json({
      ok: true,
      mensaje: 'Médico registrado exitosamente',
      datos: {
        id: resultado.insertId,
        especialidad_id: Number(especialidad_id),
        nombre,
        apellido,
        numero_colegiado,
        correo,
        telefono,
        estado: 'activo'
      }
    });
  } catch (error) {
    next(error);
  }
}

async function actualizarMedico(req, res, next) {
  try {
    const { especialidad_id, nombre, apellido, numero_colegiado, correo, telefono } = req.body;

    const [resultado] = await pool.query(
      `UPDATE medicos
       SET especialidad_id = ?, nombre = ?, apellido = ?, numero_colegiado = ?, correo = ?, telefono = ?
       WHERE id = ?`,
      [especialidad_id, nombre, apellido, numero_colegiado, correo, telefono, req.params.id]
    );

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Médico no encontrado' });
    }

    res.json({
      ok: true,
      mensaje: 'Datos del médico actualizados',
      datos: {
        id: Number(req.params.id),
        especialidad_id: Number(especialidad_id),
        nombre,
        apellido,
        numero_colegiado,
        correo,
        telefono
      }
    });
  } catch (error) {
    next(error);
  }
}

async function cambiarEstadoMedico(req, res, next) {
  try {
    const { estado } = req.body;
    const [resultado] = await pool.query('UPDATE medicos SET estado = ? WHERE id = ?', [
      estado,
      req.params.id
    ]);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Médico no encontrado' });
    }

    res.json({
      ok: true,
      mensaje: `Estado del médico actualizado a '${estado}'`,
      datos: { id: Number(req.params.id), estado }
    });
  } catch (error) {
    next(error);
  }
}

async function eliminarMedico(req, res, next) {
  try {
    const [resultado] = await pool.query('DELETE FROM medicos WHERE id = ?', [req.params.id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Médico no encontrado' });
    }
    res.json({ ok: true, mensaje: 'Médico eliminado correctamente' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listarMedicos,
  obtenerMedico,
  crearMedico,
  actualizarMedico,
  cambiarEstadoMedico,
  eliminarMedico
};
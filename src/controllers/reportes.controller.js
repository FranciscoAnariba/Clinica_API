const pool = require('../config/db');

// 1. Resumen de ingresos por rango de fechas (citas completadas)
async function ingresosPorPeriodo(req, res, next) {
  try {
    const desde = req.query.desde || '2000-01-01';
    const hasta = req.query.hasta || '2099-12-31';

    const [[resumen]] = await pool.query(
      `SELECT COUNT(DISTINCT c.id) AS citas_completadas,
              COALESCE(SUM(cs.precio_cobrado), 0) AS ingresos_totales
       FROM citas c
       LEFT JOIN cita_servicios cs ON c.id = cs.cita_id
       WHERE c.estado = 'completada'
         AND c.fecha BETWEEN ? AND ?`,
      [desde, hasta]
    );

    const [porEspecialidad] = await pool.query(
      `SELECT e.nombre AS especialidad,
              COUNT(DISTINCT c.id) AS total_citas,
              COALESCE(SUM(cs.precio_cobrado), 0) AS ingresos
       FROM citas c
       INNER JOIN medicos m ON c.medico_id = m.id
       INNER JOIN especialidades e ON m.especialidad_id = e.id
       LEFT JOIN cita_servicios cs ON c.id = cs.cita_id
       WHERE c.estado = 'completada'
         AND c.fecha BETWEEN ? AND ?
       GROUP BY e.id, e.nombre
       ORDER BY ingresos DESC`,
      [desde, hasta]
    );

    res.json({
      ok: true,
      periodo: { desde, hasta },
      resumen: {
        citas_completadas: Number(resumen.citas_completadas),
        ingresos_totales: Number(resumen.ingresos_totales)
      },
      desglose_especialidad: porEspecialidad
    });
  } catch (error) {
    next(error);
  }
}

// 2. Productividad de citas por médico
async function citasPorMedico(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT m.id AS medico_id,
              CONCAT(m.nombre, ' ', m.apellido) AS medico,
              e.nombre AS especialidad,
              COUNT(c.id) AS total_citas,
              SUM(CASE WHEN c.estado = 'completada' THEN 1 ELSE 0 END) AS completadas,
              SUM(CASE WHEN c.estado IN ('pendiente', 'confirmada') THEN 1 ELSE 0 END) AS activas,
              SUM(CASE WHEN c.estado = 'cancelada' THEN 1 ELSE 0 END) AS canceladas
       FROM medicos m
       INNER JOIN especialidades e ON m.especialidad_id = e.id
       LEFT JOIN citas c ON m.id = c.medico_id
       GROUP BY m.id, m.nombre, m.apellido, e.nombre
       ORDER BY total_citas DESC`
    );

    res.json({ ok: true, datos: rows });
  } catch (error) {
    next(error);
  }
}

// 3. Top servicios más solicitados
async function serviciosMasSolicitados(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT s.id AS servicio_id,
              s.nombre AS servicio,
              s.precio AS precio_catalogo,
              COUNT(cs.cita_id) AS veces_solicitado,
              COALESCE(SUM(cs.precio_cobrado), 0) AS total_facturado
       FROM servicios s
       LEFT JOIN cita_servicios cs ON s.id = cs.servicio_id
       LEFT JOIN citas c ON cs.cita_id = c.id AND c.estado <> 'cancelada'
       GROUP BY s.id, s.nombre, s.precio
       ORDER BY veces_solicitado DESC, total_facturado DESC`
    );

    res.json({ ok: true, datos: rows });
  } catch (error) {
    next(error);
  }
}

module.exports = { ingresosPorPeriodo, citasPorMedico, serviciosMasSolicitados };
const pool = require('../config/db');

async function crearCita(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { paciente_id, medico_id, fecha, hora, observaciones, servicios } = req.body;
    const usuario_id = req.usuario.id;

    await conn.beginTransaction();

    // 1. Verificar que el paciente exista
    const [pacientes] = await conn.query('SELECT id, nombre, apellido FROM pacientes WHERE id = ?', [
      paciente_id
    ]);
    if (pacientes.length === 0) {
      await conn.rollback();
      return res.status(404).json({ ok: false, mensaje: 'El paciente especificado no existe' });
    }

    // 2. Verificar que el médico exista y esté activo
    const [medicos] = await conn.query(
      'SELECT id, nombre, apellido, estado FROM medicos WHERE id = ?',
      [medico_id]
    );
    if (medicos.length === 0) {
      await conn.rollback();
      return res.status(404).json({ ok: false, mensaje: 'El médico especificado no existe' });
    }
    if (medicos[0].estado !== 'activo') {
      await conn.rollback();
      return res.status(409).json({
        ok: false,
        mensaje: 'No se puede agendar: el médico se encuentra inactivo'
      });
    }

    // 3. Validar disponibilidad sin traslape de horario (ventana de 30 minutos)
    const [choques] = await conn.query(
      `SELECT id, hora FROM citas
       WHERE medico_id = ?
         AND fecha = ?
         AND estado <> 'cancelada'
         AND ABS(TIME_TO_SEC(TIMEDIFF(hora, ?))) < 1800`,
      [medico_id, fecha, hora]
    );

    if (choques.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        ok: false,
        mensaje: `Conflicto de horario: el médico ya tiene una cita programada a las ${choques[0].hora} en esa fecha`
      });
    }

    // 4. Obtener y validar los servicios del catálogo
    const idsServicios = [...new Set(servicios.map((s) => Number(s.servicio_id)))];
    const [catalogoServicios] = await conn.query(
      `SELECT id, nombre, precio FROM servicios WHERE id IN (?)`,
      [idsServicios]
    );

    if (catalogoServicios.length !== idsServicios.length) {
      await conn.rollback();
      return res.status(400).json({
        ok: false,
        mensaje: 'Uno o más servicios enviados no existen en el catálogo'
      });
    }

    const mapaPrecios = new Map(catalogoServicios.map((s) => [s.id, s]));

    // 5. Insertar cabecera de la cita
    const [resCita] = await conn.query(
      `INSERT INTO citas (paciente_id, medico_id, usuario_id, fecha, hora, estado, observaciones)
       VALUES (?, ?, ?, ?, ?, 'pendiente', ?)`,
      [paciente_id, medico_id, usuario_id, fecha, hora, observaciones || null]
    );

    const citaId = resCita.insertId;
    let totalEstimado = 0;
    const detalleInsertado = [];

    // 6. Insertar servicios en cita_servicios
    for (const item of servicios) {
      const serv = mapaPrecios.get(Number(item.servicio_id));
      const precioCobrado = Number(serv.precio);
      totalEstimado += precioCobrado;

      await conn.query(
        `INSERT INTO cita_servicios (cita_id, servicio_id, precio_cobrado, notas)
         VALUES (?, ?, ?, ?)`,
        [citaId, serv.id, precioCobrado, item.notas || null]
      );

      detalleInsertado.push({
        servicio_id: serv.id,
        nombre: serv.nombre,
        precio_cobrado: precioCobrado,
        notas: item.notas || null
      });
    }

    await conn.commit();

    res.status(201).json({
      ok: true,
      mensaje: 'Cita agendada exitosamente',
      datos: {
        id: citaId,
        paciente_id: Number(paciente_id),
        medico_id: Number(medico_id),
        usuario_id,
        fecha,
        hora,
        estado: 'pendiente',
        observaciones: observaciones || null,
        total_estimado: Number(totalEstimado.toFixed(2)),
        servicios: detalleInsertado
      }
    });
  } catch (error) {
    await conn.rollback();
    next(error);
  } finally {
    conn.release();
  }
}

async function listarCitas(req, res, next) {
  try {
    const pagina = Math.max(1, parseInt(req.query.pagina) || 1);
    const limite = Math.min(50, Math.max(1, parseInt(req.query.limite) || 10));
    const offset = (pagina - 1) * limite;

    const condiciones = [];
    const parametros = [];

    if (req.query.fecha) {
      condiciones.push('c.fecha = ?');
      parametros.push(req.query.fecha);
    }
    if (req.query.medico_id) {
      condiciones.push('c.medico_id = ?');
      parametros.push(req.query.medico_id);
    }
    if (req.query.paciente_id) {
      condiciones.push('c.paciente_id = ?');
      parametros.push(req.query.paciente_id);
    }
    if (
      req.query.estado &&
      ['pendiente', 'confirmada', 'completada', 'cancelada'].includes(req.query.estado)
    ) {
      condiciones.push('c.estado = ?');
      parametros.push(req.query.estado);
    }

    const whereClause = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM citas c ${whereClause}`,
      parametros
    );

    const [rows] = await pool.query(
      `SELECT c.id, c.fecha, c.hora, c.estado, c.observaciones, c.creado_en,
              p.id AS paciente_id, CONCAT(p.nombre, ' ', p.apellido) AS paciente, p.identificacion,
              m.id AS medico_id, CONCAT(m.nombre, ' ', m.apellido) AS medico, e.nombre AS especialidad,
              u.nombre AS registrado_por,
              COALESCE(SUM(cs.precio_cobrado), 0) AS total_cita
       FROM citas c
       INNER JOIN pacientes p ON c.paciente_id = p.id
       INNER JOIN medicos m ON c.medico_id = m.id
       INNER JOIN especialidades e ON m.especialidad_id = e.id
       INNER JOIN usuarios u ON c.usuario_id = u.id
       LEFT JOIN cita_servicios cs ON c.id = cs.cita_id
       ${whereClause}
       GROUP BY c.id
       ORDER BY c.fecha DESC, c.hora ASC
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

async function obtenerCita(req, res, next) {
  try {
    const [citas] = await pool.query(
      `SELECT c.id, c.fecha, c.hora, c.estado, c.observaciones, c.creado_en,
              p.id AS paciente_id, CONCAT(p.nombre, ' ', p.apellido) AS paciente, p.identificacion, p.telefono AS telefono_paciente,
              m.id AS medico_id, CONCAT(m.nombre, ' ', m.apellido) AS medico, m.numero_colegiado, e.nombre AS especialidad,
              u.nombre AS registrado_por
       FROM citas c
       INNER JOIN pacientes p ON c.paciente_id = p.id
       INNER JOIN medicos m ON c.medico_id = m.id
       INNER JOIN especialidades e ON m.especialidad_id = e.id
       INNER JOIN usuarios u ON c.usuario_id = u.id
       WHERE c.id = ?`,
      [req.params.id]
    );

    if (citas.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Cita no encontrada' });
    }

    const [servicios] = await pool.query(
      `SELECT cs.servicio_id, s.nombre, cs.precio_cobrado, cs.notas
       FROM cita_servicios cs
       INNER JOIN servicios s ON cs.servicio_id = s.id
       WHERE cs.cita_id = ?`,
      [req.params.id]
    );

    const total = servicios.reduce((acc, item) => acc + Number(item.precio_cobrado), 0);

    res.json({
      ok: true,
      datos: {
        ...citas[0],
        total: Number(total.toFixed(2)),
        servicios
      }
    });
  } catch (error) {
    next(error);
  }
}

async function cambiarEstadoCita(req, res, next) {
  try {
    const { estado } = req.body;
    const [rows] = await pool.query('SELECT id, estado FROM citas WHERE id = ?', [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Cita no encontrada' });
    }

    const estadoActual = rows[0].estado;

    if (estadoActual === 'completada' || estadoActual === 'cancelada') {
      return res.status(409).json({
        ok: false,
        mensaje: `No se puede modificar una cita que ya se encuentra '${estadoActual}'`
      });
    }

    await pool.query('UPDATE citas SET estado = ? WHERE id = ?', [estado, req.params.id]);

    res.json({
      ok: true,
      mensaje: `Estado de la cita actualizado de '${estadoActual}' a '${estado}'`,
      datos: { id: Number(req.params.id), estado_anterior: estadoActual, estado_nuevo: estado }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { crearCita, listarCitas, obtenerCita, cambiarEstadoCita };
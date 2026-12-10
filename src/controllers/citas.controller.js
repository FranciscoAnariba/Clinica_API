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
         AND ABS(TIMESTAMPDIFF(MINUTE, hora, ?)) < 30`,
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

module.exports = { crearCita };
const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

async function ejecutarSemilla() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Limpiar datos existentes
    await conn.query('DELETE FROM cita_servicios');
    await conn.query('DELETE FROM citas');
    await conn.query('DELETE FROM medicos');
    await conn.query('DELETE FROM pacientes');
    await conn.query('DELETE FROM servicios');
    await conn.query('DELETE FROM especialidades');
    await conn.query('DELETE FROM usuarios');

    // Reiniciar AUTO_INCREMENT
    for (const tabla of ['usuarios', 'especialidades', 'pacientes', 'servicios', 'medicos', 'citas']) {
      await conn.query(`ALTER TABLE ${tabla} AUTO_INCREMENT = 1`);
    }

    // 1. Usuarios (Director = admin, Recepcionista = operador)
    const hashAdmin = await bcrypt.hash('Admin1234*', 10);
    const hashOperador = await bcrypt.hash('Operador1234*', 10);

    await conn.query(
      `INSERT INTO usuarios (nombre, correo, hash, rol, activo) VALUES
      ('Dr. Julio Iglesias (Director)', 'admin@losdolores.hn', ?, 'admin', 1),
      ('Manuela Garcia Lopez (Recepción)', 'recepcion@losdolores.hn', ?, 'operador', 1)`,
      [hashAdmin, hashOperador]
    );

    // 2. Especialidades
    await conn.query(
      `INSERT INTO especialidades (nombre, descripcion) VALUES
      ('Medicina General', 'Atención médica primaria y preventiva'),
      ('Pediatría', 'Atención médica integral para niños y adolescentes'),
      ('Cardiología', 'Diagnóstico y tratamiento de enfermedades del corazón'),
      ('Ginecología', 'Salud integral de la mujer')`
    );

    // 3. Servicios Médicos
    await conn.query(
      `INSERT INTO servicios (nombre, precio) VALUES
      ('Consulta Médica General', 500.00),
      ('Consulta Especializada', 950.00),
      ('Electrocardiograma', 650.00),
      ('Ultrasonido Diagnóstico', 1100.00),
      ('Control Pediátrico', 600.00)`
    );

    // 4. Médicos
    await conn.query(
      `INSERT INTO medicos (especialidad_id, nombre, apellido, numero_colegiado, correo, telefono, estado) VALUES
      (1, 'Roberto', 'Castellanos', 'CMH-1024', 'rcastellanos@losdolores.hn', '9988-1122', 'activo'),
      (2, 'Elena', 'Villalobos', 'CMH-2048', 'evillalobos@losdolores.hn', '9988-3344', 'activo'),
      (3, 'Marcos', 'Zelaya', 'CMH-3072', 'mzelaya@losdolores.hn', '9988-5566', 'activo'),
      (4, 'Valeria', 'Pineda', 'CMH-4096', 'vpineda@losdolores.hn', '9988-7788', 'inactivo')`
    );

    // 5. Pacientes
    await conn.query(
      `INSERT INTO pacientes (identificacion, nombre, apellido, fecha_nacimiento, correo, telefono) VALUES
      ('0801-1990-04512', 'Luis Fernando', 'Gómez', '1990-05-14', 'lgomez@correo.hn', '9812-3456'),
      ('0801-1985-11234', 'María José', 'Aguilar', '1985-11-22', 'maguilar@correo.hn', '9745-6123'),
      ('0801-2015-08910', 'Mateo', 'Cárdenas', '2015-03-08', 'padres.cardenas@correo.hn', '8890-1234'),
      ('0501-1998-02345', 'Sofía Alejandra', 'Reyes', '1998-07-30', 'sreyes@correo.hn', '3345-7890')`
    );

    await conn.commit();
    console.log('Semilla ejecutada correctamente: datos iniciales cargados en clinica_api.');
  } catch (error) {
    await conn.rollback();
    console.error('Error al ejecutar la semilla:', error.message);
  } finally {
    conn.release();
    await pool.end();
  }
}

ejecutarSemilla();
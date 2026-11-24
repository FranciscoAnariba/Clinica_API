const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function login(req, res, next) {
  try {
    const { correo, contrasena } = req.body;

    const [rows] = await pool.query(
      'SELECT id, nombre, correo, hash, rol, activo FROM usuarios WHERE correo = ?',
      [correo]
    );

    if (rows.length === 0) {
      return res.status(401).json({ ok: false, mensaje: 'Credenciales incorrectas' });
    }

    const usuario = rows[0];
    if (!usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: 'Usuario inactivo' });
    }

    const coincide = await bcrypt.compare(contrasena, usuario.hash);
    if (!coincide) {
      return res.status(401).json({ ok: false, mensaje: 'Credenciales incorrectas' });
    }

    const token = jwt.sign(
      { id: usuario.id, correo: usuario.correo, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRA || '2h' }
    );

    res.json({
      ok: true,
      mensaje: 'Inicio de sesión exitoso',
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol
      }
    });
  } catch (error) {
    next(error);
  }
}

async function registro(req, res, next) {
  try {
    const { nombre, correo, contrasena, rol } = req.body;
    const hash = await bcrypt.hash(contrasena, 10);

    const [resultado] = await pool.query(
      'INSERT INTO usuarios (nombre, correo, hash, rol) VALUES (?, ?, ?, ?)',
      [nombre, correo, hash, rol || 'operador']
    );

    res.status(201).json({
      ok: true,
      mensaje: 'Usuario registrado correctamente',
      datos: {
        id: resultado.insertId,
        nombre,
        correo,
        rol: rol || 'operador'
      }
    });
  } catch (error) {
    next(error);
  }
}

async function perfil(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, nombre, correo, rol, activo, creado_en FROM usuarios WHERE id = ?',
      [req.usuario.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Usuario no encontrado' });
    }

    res.json({ ok: true, datos: rows[0] });
  } catch (error) {
    next(error);
  }
}

module.exports = { login, registro, perfil };
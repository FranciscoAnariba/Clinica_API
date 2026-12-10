const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pool = require('./config/db');
const manejadorErrores = require('./middlewares/error.middleware');

const authRoutes = require('./routes/auth.routes');
const especialidadesRoutes = require('./routes/especialidades.routes');
const serviciosRoutes = require('./routes/servicios.routes');
const pacientesRoutes = require('./routes/pacientes.routes');
const medicosRoutes = require('./routes/medicos.routes');
const citasRoutes = require('./routes/citas.routes');
const reportesRoutes = require('./routes/reportes.routes');

const app = express();

// Seguridad y middlewares globales
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGEN || '*' }));
app.use(express.json());

// Endpoint de salud (público)
app.get('/api/salud', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      ok: true,
      servicio: 'Clinica API - Los Dolores',
      baseDatos: 'conectada',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/especialidades', especialidadesRoutes);
app.use('/api/servicios', serviciosRoutes);
app.use('/api/pacientes', pacientesRoutes);
app.use('/api/medicos', medicosRoutes);
app.use('/api/citas', citasRoutes);
app.use('/api/reportes', reportesRoutes);

// Ruta 404 para endpoints no encontrados
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
});

// Manejador centralizado de errores
app.use(manejadorErrores);

module.exports = app;
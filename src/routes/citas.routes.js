const { Router } = require('express');
const { body, param } = require('express-validator');
const ctrl = require('../controladores/citas.controller');
const { verificarToken } = require('../middlewares/auth.middleware');
const { validarCampos } = require('../middlewares/validar.middleware');

const router = Router();

router.use(verificarToken);

router.get('/', ctrl.listarCitas);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID de cita inválido'), validarCampos],
  ctrl.obtenerCita
);

router.post(
  '/',
  [
    body('paciente_id').isInt({ min: 1 }).withMessage('ID de paciente inválido'),
    body('medico_id').isInt({ min: 1 }).withMessage('ID de médico inválido'),
    body('fecha').isISO8601().withMessage('Fecha inválida (use YYYY-MM-DD)'),
    body('hora')
      .matches(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/)
      .withMessage('Hora inválida (use HH:MM o HH:MM:SS)'),
    body('observaciones').optional().isString().isLength({ max: 255 }),
    body('servicios')
      .isArray({ min: 1 })
      .withMessage('Debe incluir al menos un servicio médico en la cita'),
    body('servicios.*.servicio_id')
      .isInt({ min: 1 })
      .withMessage('Cada servicio debe tener un servicio_id válido'),
    body('servicios.*.notas').optional().isString().isLength({ max: 150 }),
    validarCampos
  ],
  ctrl.crearCita
);

router.patch(
  '/:id/estado',
  [
    param('id').isInt({ min: 1 }).withMessage('ID de cita inválido'),
    body('estado')
      .isIn(['pendiente', 'confirmada', 'completada', 'cancelada'])
      .withMessage("El estado debe ser 'pendiente', 'confirmada', 'completada' o 'cancelada'"),
    validarCampos
  ],
  ctrl.cambiarEstadoCita
);

module.exports = router;
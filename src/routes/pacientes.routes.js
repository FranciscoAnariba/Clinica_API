const { Router } = require('express');
const { body, param } = require('express-validator');
const ctrl = require('../controllers/pacientes.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth.middleware');
const { validarCampos } = require('../middlewares/validar.middleware');

const router = Router();

router.use(verificarToken);

const reglasPaciente = [
  body('identificacion').trim().notEmpty().withMessage('La identificación (DNI) es obligatoria'),
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('apellido').trim().notEmpty().withMessage('El apellido es obligatorio'),
  body('fecha_nacimiento').isISO8601().withMessage('Fecha de nacimiento inválida (use YYYY-MM-DD)'),
  body('correo').isEmail().withMessage('Correo electrónico inválido'),
  body('telefono').trim().notEmpty().withMessage('El teléfono es obligatorio'),
  validarCampos
];

router.get('/', ctrl.listarPacientes);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID inválido'), validarCampos],
  ctrl.obtenerPaciente
);

router.post('/', reglasPaciente, ctrl.crearPaciente);

router.put(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID inválido'), ...reglasPaciente],
  ctrl.actualizarPaciente
);

router.delete(
  '/:id',
  [esAdmin, param('id').isInt({ min: 1 }).withMessage('ID inválido'), validarCampos],
  ctrl.eliminarPaciente
);

module.exports = router;
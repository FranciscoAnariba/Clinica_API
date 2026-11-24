const { Router } = require('express');
const { body, param } = require('express-validator');
const ctrl = require('../controllers/medicos.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth.middleware');
const { validarCampos } = require('../middlewares/validar.middleware');

const router = Router();

router.use(verificarToken);

const reglasMedico = [
  body('especialidad_id').isInt({ min: 1 }).withMessage('ID de especialidad inválido'),
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('apellido').trim().notEmpty().withMessage('El apellido es obligatorio'),
  body('numero_colegiado').trim().notEmpty().withMessage('El número de colegiado es obligatorio'),
  body('correo').isEmail().withMessage('Correo electrónico inválido'),
  body('telefono').trim().notEmpty().withMessage('El teléfono es obligatorio'),
  validarCampos
];

router.get('/', ctrl.listarMedicos);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID inválido'), validarCampos],
  ctrl.obtenerMedico
);

router.post('/', [esAdmin, ...reglasMedico], ctrl.crearMedico);

router.put(
  '/:id',
  [esAdmin, param('id').isInt({ min: 1 }).withMessage('ID inválido'), ...reglasMedico],
  ctrl.actualizarMedico
);

router.patch(
  '/:id/estado',
  [
    esAdmin,
    param('id').isInt({ min: 1 }).withMessage('ID inválido'),
    body('estado').isIn(['activo', 'inactivo']).withMessage("El estado debe ser 'activo' o 'inactivo'"),
    validarCampos
  ],
  ctrl.cambiarEstadoMedico
);

router.delete(
  '/:id',
  [esAdmin, param('id').isInt({ min: 1 }).withMessage('ID inválido'), validarCampos],
  ctrl.eliminarMedico
);

module.exports = router;
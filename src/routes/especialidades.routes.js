const { Router } = require('express');
const { body, param } = require('express-validator');
const ctrl = require('../controllers/especialidades.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth.middleware');
const { validarCampos } = require('../middlewares/validar.middleware');

const router = Router();

router.use(verificarToken);

router.get('/', ctrl.listarEspecialidades);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID inválido'), validarCampos],
  ctrl.obtenerEspecialidad
);

router.post(
  '/',
  [
    esAdmin,
    body('nombre').trim().notEmpty().withMessage('El nombre de la especialidad es obligatorio'),
    body('descripcion').optional().isString(),
    validarCampos
  ],
  ctrl.crearEspecialidad
);

router.put(
  '/:id',
  [
    esAdmin,
    param('id').isInt({ min: 1 }).withMessage('ID inválido'),
    body('nombre').trim().notEmpty().withMessage('El nombre de la especialidad es obligatorio'),
    body('descripcion').optional().isString(),
    validarCampos
  ],
  ctrl.actualizarEspecialidad
);

router.delete(
  '/:id',
  [esAdmin, param('id').isInt({ min: 1 }).withMessage('ID inválido'), validarCampos],
  ctrl.eliminarEspecialidad
);

module.exports = router;
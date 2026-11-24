const { Router } = require('express');
const { body, param } = require('express-validator');
const ctrl = require('../controllers/servicios.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth.middleware');
const { validarCampos } = require('../middlewares/validar.middleware');

const router = Router();

router.use(verificarToken);

router.get('/', ctrl.listarServicios);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID inválido'), validarCampos],
  ctrl.obtenerServicio
);

router.post(
  '/',
  [
    esAdmin,
    body('nombre').trim().notEmpty().withMessage('El nombre del servicio es requerido'),
    body('precio').isFloat({ min: 0 }).withMessage('El precio debe ser un número mayor o igual a 0'),
    validarCampos
  ],
  ctrl.crearServicio
);

router.put(
  '/:id',
  [
    esAdmin,
    param('id').isInt({ min: 1 }).withMessage('ID inválido'),
    body('nombre').trim().notEmpty().withMessage('El nombre del servicio es requerido'),
    body('precio').isFloat({ min: 0 }).withMessage('El precio debe ser un número mayor o igual a 0'),
    validarCampos
  ],
  ctrl.actualizarServicio
);

router.delete(
  '/:id',
  [esAdmin, param('id').isInt({ min: 1 }).withMessage('ID inválido'), validarCampos],
  ctrl.eliminarServicio
);

module.exports = router;
const { Router } = require('express');
const { body } = require('express-validator');
const { login, registro, perfil } = require('../controllers/auth.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth.middleware');
const { validarCampos } = require('../middlewares/validar.middleware');

const router = Router();

router.post(
  '/login',
  [
    body('correo').isEmail().withMessage('Debe ingresar un correo válido'),
    body('contrasena').notEmpty().withMessage('La contraseña es requerida'),
    validarCampos
  ],
  login
);

router.post(
  '/registro',
  [
    verificarToken,
    esAdmin,
    body('nombre').trim().notEmpty().withMessage('El nombre es requerido'),
    body('correo').isEmail().withMessage('Correo electrónico inválido'),
    body('contrasena')
      .isLength({ min: 8 })
      .withMessage('La contraseña debe tener al menos 8 caracteres'),
    body('rol')
      .optional()
      .isIn(['admin', 'operador'])
      .withMessage('El rol debe ser admin u operador'),
    validarCampos
  ],
  registro
);

router.get('/perfil', verificarToken, perfil);

module.exports = router;
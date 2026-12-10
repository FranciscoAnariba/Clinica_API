const { Router } = require('express');
const ctrl = require('../controladores/reportes.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth.middleware');

const router = Router();

router.use(verificarToken, esAdmin);

router.get('/ingresos', ctrl.ingresosPorPeriodo);
router.get('/citas-por-medico', ctrl.citasPorMedico);
router.get('/servicios-top', ctrl.serviciosMasSolicitados);

module.exports = router;
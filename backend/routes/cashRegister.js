const express = require('express');
const router = express.Router();
const {
  openCashRegister,
  closeCashRegister,
  getActiveCashRegister,
  getCashRegisterHistory
} = require('../controllers/cashRegisterController');
const { protect } = require('../middleware/auth');
const { tenantFilter } = require('../middleware/tenantFilter');

// Todas las rutas requieren autenticación y filtrado por tenant
router.use(protect);
router.use(tenantFilter);

router.post('/open', openCashRegister);
router.post('/close', closeCashRegister);
router.get('/active', getActiveCashRegister);
router.get('/history', getCashRegisterHistory);

module.exports = router;

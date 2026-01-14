const express = require('express');
const router = express.Router();
const {
  openCashRegister,
  closeCashRegister,
  getActiveCashRegister,
  getCashRegisterHistory
} = require('../controllers/cashRegisterController');
const { protect } = require('../middleware/auth');

// Todas las rutas requieren autenticación
router.use(protect);

router.post('/open', openCashRegister);
router.post('/close', closeCashRegister);
router.get('/active', getActiveCashRegister);
router.get('/history', getCashRegisterHistory);

module.exports = router;

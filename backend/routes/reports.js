const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getTopSellingProducts,
  getSalesByPaymentMethod,
  getWeeklySales,
  getCashStatus,
  getLowRotationProducts,
  getProfitMargins
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');
const { tenantFilter } = require('../middleware/tenantFilter');

// Todas las rutas requieren autenticación y filtrado por tenant
router.use(protect);
router.use(tenantFilter);

router.get('/dashboard', getDashboard);
router.get('/products/top-selling', getTopSellingProducts);
router.get('/products/low-rotation', getLowRotationProducts);
router.get('/products/profit-margin', getProfitMargins);
router.get('/sales/by-method', getSalesByPaymentMethod);
router.get('/sales/weekly', getWeeklySales);
router.get('/cash-status', getCashStatus);

module.exports = router;

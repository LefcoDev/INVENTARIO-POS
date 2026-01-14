const express = require('express');
const router = express.Router();
const {
  createSale,
  getSales,
  getSaleById,
  getSaleByTicketId
} = require('../controllers/saleController');
const { protect } = require('../middleware/auth');
const { validateSale, validateDateRange } = require('../middleware/validators');
const { tenantFilter } = require('../middleware/tenantFilter');

// Todas las rutas requieren autenticación y filtrado por tenant
router.use(protect);
router.use(tenantFilter);

router.route('/')
  .post(validateSale, createSale)
  .get(validateDateRange, getSales);

router.get('/ticket/:ticketId', getSaleByTicketId);
router.get('/:id', getSaleById);

module.exports = router;

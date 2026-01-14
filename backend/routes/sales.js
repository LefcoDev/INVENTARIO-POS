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

// Todas las rutas requieren autenticación
router.use(protect);

router.route('/')
  .post(validateSale, createSale)
  .get(validateDateRange, getSales);

router.get('/ticket/:ticketId', getSaleByTicketId);
router.get('/:id', getSaleById);

module.exports = router;

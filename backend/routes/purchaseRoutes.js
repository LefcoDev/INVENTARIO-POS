const express = require('express');
const router = express.Router();
const purchaseController = require('../controllers/purchaseController');
const { protect } = require('../middleware/auth');

router.get('/', protect, purchaseController.getPurchases);
router.get('/stats', protect, purchaseController.getPurchaseStats);
router.get('/:id', protect, purchaseController.getPurchaseById);
router.post('/', protect, purchaseController.createPurchase);
router.put('/:id/payment', protect, purchaseController.updatePaymentStatus);

module.exports = router;

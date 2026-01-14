const express = require('express');
const router = express.Router();
const purchaseController = require('../controllers/purchaseController');
const { protect } = require('../middleware/auth');
const { tenantFilter } = require('../middleware/tenantFilter');

router.use(protect);
router.use(tenantFilter);

router.get('/', purchaseController.getPurchases);
router.get('/stats', purchaseController.getPurchaseStats);
router.get('/:id', purchaseController.getPurchaseById);
router.post('/', purchaseController.createPurchase);
router.put('/:id/payment', purchaseController.updatePaymentStatus);

module.exports = router;

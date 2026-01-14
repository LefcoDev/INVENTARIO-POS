const express = require('express');
const router = express.Router();
const returnController = require('../controllers/returnController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/', protect, returnController.createReturn);
router.get('/', protect, returnController.getReturns);
router.get('/stats', protect, returnController.getReturnsStats);
router.get('/sale/:saleId', protect, returnController.getReturnsBySale);
router.get('/:id', protect, returnController.getReturnById);
router.put('/:id/approve', protect, upload.single('wastePhoto'), returnController.approveReturn);
router.put('/:id/reject', protect, returnController.rejectReturn);

module.exports = router;

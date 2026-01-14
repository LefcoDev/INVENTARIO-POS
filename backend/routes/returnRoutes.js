const express = require('express');
const router = express.Router();
const returnController = require('../controllers/returnController');
const { protect, validateRole } = require('../middleware/auth');
const { validateFeature } = require('../middleware/validateFeature');
const { tenantFilter } = require('../middleware/tenantFilter');
const upload = require('../middleware/upload');

router.use(protect);
router.use(tenantFilter);
router.use(validateFeature('returns'));

router.post('/', returnController.createReturn);
router.get('/', returnController.getReturns);
router.get('/stats', returnController.getReturnsStats);
router.get('/sale/:saleId', returnController.getReturnsBySale);
router.get('/:id', returnController.getReturnById);
router.put('/:id/approve', validateRole('admin', 'superadmin'), upload.single('wastePhoto'), returnController.approveReturn);
router.put('/:id/reject', validateRole('admin', 'superadmin'), returnController.rejectReturn);

module.exports = router;

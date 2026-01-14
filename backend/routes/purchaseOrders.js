const express = require('express');
const router = express.Router();
const { suggestPOs, createPODraft, receivePOById, listPOs, getPOById, updatePO, getPOAudits } = require('../controllers/purchaseController');
const { protect, validateRole } = require('../middleware/auth');
const { validateFeature } = require('../middleware/validateFeature');
const { tenantFilter } = require('../middleware/tenantFilter');

router.use(protect);
router.use(tenantFilter);
router.use(validateFeature('purchase_orders'));

router.get('/suggestions', validateRole('admin', 'superadmin'), suggestPOs);
router.get('/', listPOs);
router.get('/:id', getPOById);
router.get('/:id/audits', getPOAudits);
router.post('/', validateRole('admin', 'superadmin'), createPODraft);
router.post('/:id/receive', validateRole('admin', 'superadmin'), receivePOById);
router.put('/:id', validateRole('admin', 'superadmin'), updatePO);

module.exports = router;

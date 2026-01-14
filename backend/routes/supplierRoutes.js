const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const { protect, validateRole } = require('../middleware/auth');
const { validateFeature } = require('../middleware/validateFeature');
const { tenantFilter } = require('../middleware/tenantFilter');

router.use(protect);
router.use(tenantFilter);
router.use(validateFeature('suppliers'));

router.get('/', supplierController.getSuppliers);
router.get('/:id', supplierController.getSupplierById);
router.post('/', validateRole('admin', 'superadmin'), supplierController.createSupplier);
router.put('/:id', validateRole('admin', 'superadmin'), supplierController.updateSupplier);
router.delete('/:id', validateRole('admin', 'superadmin'), supplierController.deleteSupplier);

module.exports = router;

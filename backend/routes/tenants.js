const express = require('express');
const router = express.Router();
const {
  getTenants,
  getTenantById,
  toggleTenantActive,
  deleteTenant,
  updateTenant
} = require('../controllers/tenantController');
const { protect, validateRole } = require('../middleware/auth');

// Todas las rutas requieren autenticación y ser superadmin
router.use(protect);
router.use(validateRole('superadmin'));

router.get('/', getTenants);
router.get('/:id', getTenantById);
router.patch('/:id/toggle-active', toggleTenantActive);
router.delete('/:id', deleteTenant);
router.put('/:id', updateTenant);

module.exports = router;

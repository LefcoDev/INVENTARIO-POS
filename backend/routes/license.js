const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { requireSuperAdmin } = require('../middleware/validateFeature');
const {
  getLicenseConfig,
  updateLicenseConfig,
  regenerateLicenseKey,
  checkModuleStatus,
  getEnabledModules
} = require('../controllers/licenseController');
const { createClientAdmin } = require('../controllers/clientAdminController');

// Rutas públicas para usuarios autenticados
router.get('/enabled-modules', protect, getEnabledModules);
router.get('/module/:moduleName', protect, checkModuleStatus);

// Rutas protegidas para superadmin
router.get('/', protect, getLicenseConfig);
router.put('/', protect, requireSuperAdmin, updateLicenseConfig);
router.post('/regenerate-key', protect, requireSuperAdmin, regenerateLicenseKey);
router.post('/create-admin', protect, requireSuperAdmin, createClientAdmin);

module.exports = router;

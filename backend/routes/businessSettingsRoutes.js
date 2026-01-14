const express = require('express');
const router = express.Router();
const { getBusinessSettings, updateBusinessSettings } = require('../controllers/businessSettingsController');
const { protect } = require('../middleware/auth');
const { tenantFilter } = require('../middleware/tenantFilter');

router.get('/', protect, tenantFilter, getBusinessSettings);
router.put('/', protect, tenantFilter, updateBusinessSettings);

module.exports = router;

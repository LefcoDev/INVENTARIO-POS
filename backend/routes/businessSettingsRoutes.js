const express = require('express');
const router = express.Router();
const { getBusinessSettings, updateBusinessSettings } = require('../controllers/businessSettingsController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getBusinessSettings);
router.put('/', protect, updateBusinessSettings);

module.exports = router;

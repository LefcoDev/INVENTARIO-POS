const express = require('express');
const router = express.Router();
const { getCategories, createCategory } = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');
const { validateRole } = require('../middleware/validateRole');

// Todas las rutas requieren autenticación
router.use(protect);

router.route('/')
  .get(getCategories)
  .post(validateRole('admin'), createCategory);

module.exports = router;

const express = require('express');
const router = express.Router();
const { 
  getCategories, 
  createCategory, 
  updateCategory, 
  deleteCategory 
} = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');
const { validateRole } = require('../middleware/validateRole');

// Todas las rutas requieren autenticación
router.use(protect);

router.route('/')
  .get(getCategories)
  .post(validateRole('admin'), createCategory);

router.route('/:id')
  .put(validateRole('admin'), updateCategory)
  .delete(validateRole('admin'), deleteCategory);

module.exports = router;

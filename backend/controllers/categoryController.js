const Category = require('../models/Category');
const socketEvents = require('../utils/socketEvents');

// @desc    Obtener todas las categorías
// @route   GET /api/categories
// @access  Private
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 });
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener categorías', error: error.message });
  }
};

// @desc    Crear nueva categoría
// @route   POST /api/categories
// @access  Private/Admin
const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'El nombre es obligatorio' });
    }

    const categoryExists = await Category.findOne({ name });

    if (categoryExists) {
      return res.status(400).json({ message: 'La categoría ya existe' });
    }

    const category = await Category.create({ name, description, tenantId: req.user.tenantId });

    // Emitir evento de socket
    socketEvents.emitCategoryCreated(category);

    res.status(201).json({
      message: 'Categoría creada exitosamente',
      category
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al crear categoría', error: error.message });
  }
};

// @desc    Actualizar categoría
// @route   PUT /api/categories/:id
// @access  Private/Admin
const updateCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'El nombre es obligatorio' });
    }

    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ message: 'Categoría no encontrada' });
    }

    // Verificar si el nuevo nombre ya existe (excepto en la misma categoría)
    const categoryExists = await Category.findOne({ 
      name, 
      _id: { $ne: req.params.id } 
    });

    if (categoryExists) {
      return res.status(400).json({ message: 'Ya existe una categoría con ese nombre' });
    }

    category.name = name;
    category.description = description || category.description;
    await category.save();

    // Emitir evento de socket
    socketEvents.emitCategoryUpdated(category);

    res.json({
      message: 'Categoría actualizada exitosamente',
      category
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al actualizar categoría', error: error.message });
  }
};

// @desc    Eliminar categoría (soft delete)
// @route   DELETE /api/categories/:id
// @access  Private/Admin
const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ message: 'Categoría no encontrada' });
    }

    // Verificar si hay productos asociados
    const Product = require('../models/Product');
    const productsCount = await Product.countDocuments({ category: req.params.id });

    if (productsCount > 0) {
      return res.status(400).json({ 
        message: `No se puede eliminar. Hay ${productsCount} producto(s) asociado(s) a esta categoría` 
      });
    }

    // Soft delete
    category.isActive = false;
    await category.save();

    // Emitir evento de socket
    socketEvents.emitCategoryDeleted(req.params.id);

    res.json({ message: 'Categoría eliminada exitosamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error al eliminar categoría', error: error.message });
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
};

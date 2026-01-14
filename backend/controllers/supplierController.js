const Supplier = require('../models/Supplier');

// @desc    Obtener todos los proveedores
// @route   GET /api/suppliers
// @access  Private
exports.getSuppliers = async (req, res) => {
  try {
    const { search, isActive, limit = 50, page = 1 } = req.query;
    
    const query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { businessName: { $regex: search, $options: 'i' } },
        { rut: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    
    const suppliers = await Supplier.find(query)
      .sort({ name: 1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Supplier.countDocuments(query);
    
    res.json({
      suppliers,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    console.error('Error al obtener proveedores:', error);
    res.status(500).json({ message: 'Error al obtener proveedores', error: error.message });
  }
};

// @desc    Obtener un proveedor por ID
// @route   GET /api/suppliers/:id
// @access  Private
exports.getSupplierById = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    
    if (!supplier) {
      return res.status(404).json({ message: 'Proveedor no encontrado' });
    }
    
    res.json(supplier);
  } catch (error) {
    console.error('Error al obtener proveedor:', error);
    res.status(500).json({ message: 'Error al obtener proveedor', error: error.message });
  }
};

// @desc    Crear nuevo proveedor
// @route   POST /api/suppliers
// @access  Private
exports.createSupplier = async (req, res) => {
  try {
    const supplier = new Supplier(req.body);
    await supplier.save();
    
    res.status(201).json({
      message: 'Proveedor creado exitosamente',
      supplier
    });
  } catch (error) {
    console.error('Error al crear proveedor:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({ message: 'El RUT ya está registrado' });
    }
    
    res.status(500).json({ message: 'Error al crear proveedor', error: error.message });
  }
};

// @desc    Actualizar proveedor
// @route   PUT /api/suppliers/:id
// @access  Private
exports.updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!supplier) {
      return res.status(404).json({ message: 'Proveedor no encontrado' });
    }
    
    res.json({
      message: 'Proveedor actualizado exitosamente',
      supplier
    });
  } catch (error) {
    console.error('Error al actualizar proveedor:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({ message: 'El RUT ya está registrado' });
    }
    
    res.status(500).json({ message: 'Error al actualizar proveedor', error: error.message });
  }
};

// @desc    Eliminar (desactivar) proveedor
// @route   DELETE /api/suppliers/:id
// @access  Private
exports.deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    
    if (!supplier) {
      return res.status(404).json({ message: 'Proveedor no encontrado' });
    }
    
    supplier.isActive = false;
    await supplier.save();
    
    res.json({ message: 'Proveedor desactivado exitosamente' });
  } catch (error) {
    console.error('Error al eliminar proveedor:', error);
    res.status(500).json({ message: 'Error al eliminar proveedor', error: error.message });
  }
};

const Tenant = require('../models/Tenant');
const User = require('../models/User');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const StockMovement = require('../models/StockMovement');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const PurchaseOrder = require('../models/PurchaseOrder');
const Expense = require('../models/Expense');
const Return = require('../models/Return');
const CashRegister = require('../models/CashRegister');
const BusinessSettings = require('../models/BusinessSettings');
const logger = require('../utils/logger');

// @desc    Obtener todos los tenants (solo superadmin)
// @route   GET /api/tenants
// @access  Private/SuperAdmin
const getTenants = async (req, res) => {
  try {
    const tenants = await Tenant.find()
      .populate('primaryAdmin', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    // Agregar estadísticas para cada tenant
    const tenantsWithStats = await Promise.all(
      tenants.map(async (tenant) => {
        const [userCount, productCount, salesCount] = await Promise.all([
          User.countDocuments({ tenantId: tenant._id }),
          Product.countDocuments({ tenantId: tenant._id }),
          Sale.countDocuments({ tenantId: tenant._id })
        ]);

        return {
          ...tenant.toObject(),
          userCount,
          productCount,
          salesCount
        };
      })
    );

    res.json({ success: true, data: tenantsWithStats });
  } catch (error) {
    logger.error('Error obteniendo tenants:', error);
    res.status(500).json({ message: 'Error al obtener empresas', error: error.message });
  }
};

// @desc    Obtener un tenant por ID
// @route   GET /api/tenants/:id
// @access  Private/SuperAdmin
const getTenantById = async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.params.id)
      .populate('primaryAdmin', 'name email role')
      .populate('createdBy', 'name email');

    if (!tenant) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

    // Obtener estadísticas del tenant
    const [userCount, productCount, salesCount] = await Promise.all([
      User.countDocuments({ tenantId: tenant._id }),
      Product.countDocuments({ tenantId: tenant._id }),
      Sale.countDocuments({ tenantId: tenant._id })
    ]);

    res.json({
      tenant,
      stats: {
        users: userCount,
        products: productCount,
        sales: salesCount
      }
    });
  } catch (error) {
    logger.error('Error obteniendo tenant:', error);
    res.status(500).json({ message: 'Error al obtener empresa', error: error.message });
  }
};

// @desc    Bloquear/Desbloquear tenant
// @route   PATCH /api/tenants/:id/toggle-active
// @access  Private/SuperAdmin
const toggleTenantActive = async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.params.id);

    if (!tenant) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

    tenant.isActive = !tenant.isActive;
    await tenant.save();

    logger.info(`Tenant ${tenant.isActive ? 'activado' : 'bloqueado'}`, {
      tenantId: tenant._id,
      tenantName: tenant.name,
      adminId: req.user.userId
    });

    res.json({
      message: `Empresa ${tenant.isActive ? 'activada' : 'bloqueada'} exitosamente`,
      tenant
    });
  } catch (error) {
    logger.error('Error cambiando estado de tenant:', error);
    res.status(500).json({ message: 'Error al cambiar estado', error: error.message });
  }
};

// @desc    Eliminar tenant y todos sus datos (delete en cascada)
// @route   DELETE /api/tenants/:id
// @access  Private/SuperAdmin
const deleteTenant = async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.params.id);

    if (!tenant) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

    logger.info('Iniciando eliminación en cascada de tenant', {
      tenantId: tenant._id,
      tenantName: tenant.name,
      adminId: req.user.userId
    });

    // Contador de registros eliminados
    const deletedCounts = {};

    // Eliminar todos los datos relacionados con el tenant
    deletedCounts.users = await User.deleteMany({ tenantId: tenant._id });
    deletedCounts.products = await Product.deleteMany({ tenantId: tenant._id });
    deletedCounts.sales = await Sale.deleteMany({ tenantId: tenant._id });
    deletedCounts.stockMovements = await StockMovement.deleteMany({ tenantId: tenant._id });
    deletedCounts.categories = await Category.deleteMany({ tenantId: tenant._id });
    deletedCounts.suppliers = await Supplier.deleteMany({ tenantId: tenant._id });
    deletedCounts.purchases = await Purchase.deleteMany({ tenantId: tenant._id });
    deletedCounts.purchaseOrders = await PurchaseOrder.deleteMany({ tenantId: tenant._id });
    deletedCounts.expenses = await Expense.deleteMany({ tenantId: tenant._id });
    deletedCounts.returns = await Return.deleteMany({ tenantId: tenant._id });
    deletedCounts.cashRegisters = await CashRegister.deleteMany({ tenantId: tenant._id });
    deletedCounts.businessSettings = await BusinessSettings.deleteMany({ tenantId: tenant._id });

    // Eliminar el tenant
    await tenant.deleteOne();

    logger.info('Tenant eliminado exitosamente con todos sus datos', {
      tenantId: tenant._id,
      tenantName: tenant.name,
      deletedCounts
    });

    res.json({
      message: 'Empresa y todos sus datos eliminados exitosamente',
      tenant: {
        id: tenant._id,
        name: tenant.name
      },
      deletedCounts: {
        users: deletedCounts.users.deletedCount,
        products: deletedCounts.products.deletedCount,
        sales: deletedCounts.sales.deletedCount,
        stockMovements: deletedCounts.stockMovements.deletedCount,
        categories: deletedCounts.categories.deletedCount,
        suppliers: deletedCounts.suppliers.deletedCount,
        purchases: deletedCounts.purchases.deletedCount,
        purchaseOrders: deletedCounts.purchaseOrders.deletedCount,
        expenses: deletedCounts.expenses.deletedCount,
        returns: deletedCounts.returns.deletedCount,
        cashRegisters: deletedCounts.cashRegisters.deletedCount,
        businessSettings: deletedCounts.businessSettings.deletedCount
      }
    });
  } catch (error) {
    logger.error('Error eliminando tenant:', error);
    res.status(500).json({ message: 'Error al eliminar empresa', error: error.message });
  }
};

// @desc    Actualizar información del tenant
// @route   PUT /api/tenants/:id
// @access  Private/SuperAdmin
const updateTenant = async (req, res) => {
  try {
    const { name, businessName, rut, email, phone, address, city, notes, modules, newPassword } = req.body;

    const tenant = await Tenant.findById(req.params.id);

    if (!tenant) {
      return res.status(404).json({ message: 'Empresa no encontrada' });
    }

    // Actualizar campos básicos
    if (name) tenant.name = name;
    if (businessName) tenant.businessName = businessName;
    if (rut !== undefined) tenant.rut = rut;
    if (email) tenant.email = email;
    if (phone !== undefined) tenant.phone = phone;
    if (address !== undefined) tenant.address = address;
    if (city !== undefined) tenant.city = city;
    if (notes !== undefined) tenant.notes = notes;

    // Actualizar módulos si se envían
    if (modules && typeof modules === 'object') {
      const validModules = [
        'inventory', 'purchase_orders', 'returns', 'advanced_reports', 
        'expenses', 'suppliers', 'multiple_users', 'barcode_scanner', 'sales'
      ];

      validModules.forEach(moduleName => {
        if (modules[moduleName] !== undefined && tenant.modules[moduleName]) {
          tenant.modules[moduleName].enabled = Boolean(modules[moduleName].enabled);
          // Mantener name y description si se envían
          if (modules[moduleName].name) {
            tenant.modules[moduleName].name = modules[moduleName].name;
          }
          if (modules[moduleName].description !== undefined) {
            tenant.modules[moduleName].description = modules[moduleName].description;
          }
        }
      });

      // Marcar como modificado para que Mongoose lo guarde
      tenant.markModified('modules');

      logger.info('Módulos de tenant actualizados', {
        tenantId: tenant._id,
        tenantName: tenant.name,
        modules: Object.keys(modules).reduce((acc, key) => {
          acc[key] = modules[key].enabled;
          return acc;
        }, {}),
        adminId: req.user.userId
      });
    }

    await tenant.save();

    // Cambiar contraseña del admin principal si se proporciona
    if (newPassword && newPassword.trim().length >= 6) {
      if (tenant.primaryAdmin) {
        const User = require('../models/User');
        const bcrypt = require('bcryptjs');
        
        const adminUser = await User.findById(tenant.primaryAdmin);
        if (adminUser) {
          const salt = await bcrypt.genSalt(10);
          adminUser.password = await bcrypt.hash(newPassword, salt);
          await adminUser.save();
          
          logger.info('Contraseña del admin principal actualizada', {
            tenantId: tenant._id,
            tenantName: tenant.name,
            adminEmail: adminUser.email,
            updatedBy: req.user.userId
          });
        }
      }
    }

    logger.info('Tenant actualizado', {
      tenantId: tenant._id,
      tenantName: tenant.name,
      adminId: req.user.userId
    });

    res.json({
      message: 'Empresa actualizada exitosamente',
      tenant
    });
  } catch (error) {
    logger.error('Error actualizando tenant:', error);
    res.status(500).json({ message: 'Error al actualizar empresa', error: error.message });
  }
};

module.exports = {
  getTenants,
  getTenantById,
  toggleTenantActive,
  deleteTenant,
  updateTenant
};

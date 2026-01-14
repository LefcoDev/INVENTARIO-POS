const mongoose = require('mongoose');

// Schema para los módulos individuales
const moduleSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: true },
  name: { type: String, required: true },
  description: { type: String, default: '' }
}, { _id: false });

const tenantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  businessName: {
    type: String,
    required: true,
    trim: true
  },
  rut: {
    type: String,
    trim: true,
    default: ''
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  address: {
    type: String,
    trim: true,
    default: ''
  },
  city: {
    type: String,
    trim: true,
    default: ''
  },
  // Admin principal del tenant
  primaryAdmin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  // Licencia asociada
  licenseKey: {
    type: String,
    required: true,
    unique: true
  },
  // Módulos/Funcionalidades contratadas por este tenant
  modules: {
    inventory: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Inventario',
        description: 'Control avanzado de stock, movimientos y alertas'
      })
    },
    purchase_orders: {
      type: moduleSchema,
      default: () => ({
        enabled: false,
        name: 'Órdenes de Compra',
        description: 'Gestión de órdenes de compra y recepción de mercadería'
      })
    },
    returns: {
      type: moduleSchema,
      default: () => ({
        enabled: false,
        name: 'Devoluciones',
        description: 'Sistema de devoluciones y reembolsos'
      })
    },
    advanced_reports: {
      type: moduleSchema,
      default: () => ({
        enabled: false,
        name: 'Reportes Avanzados',
        description: 'Reportes de rentabilidad, rotación y análisis de productos'
      })
    },
    expenses: {
      type: moduleSchema,
      default: () => ({
        enabled: false,
        name: 'Gastos',
        description: 'Registro y seguimiento de gastos operacionales'
      })
    },
    suppliers: {
      type: moduleSchema,
      default: () => ({
        enabled: false,
        name: 'Proveedores',
        description: 'Administración de proveedores y compras'
      })
    },
    multiple_users: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Usuarios',
        description: 'Gestión de múltiples cajeros y roles'
      })
    },
    barcode_scanner: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Escáner de Códigos',
        description: 'Escaneo de códigos de barras y búsqueda automática'
      })
    },
    sales: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Punto de Venta',
        description: 'Sistema de ventas y registro de transacciones'
      })
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  notes: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true
});

// Índices
tenantSchema.index({ licenseKey: 1 });
tenantSchema.index({ isActive: 1 });
tenantSchema.index({ email: 1 });

// Método para verificar si un módulo está habilitado para este tenant
tenantSchema.methods.isModuleEnabled = function(moduleName) {
  return this.modules[moduleName]?.enabled || false;
};

module.exports = mongoose.model('Tenant', tenantSchema);

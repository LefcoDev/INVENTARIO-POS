const mongoose = require('mongoose');

const moduleSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: true },
  name: { type: String, required: true },
  description: { type: String, default: '' }
}, { _id: false });

const licenseConfigSchema = new mongoose.Schema({
  // Módulos del sistema
  modules: {
    inventory: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Gestión de Inventario',
        description: 'Control avanzado de stock, movimientos y alertas'
      })
    },
    purchase_orders: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Órdenes de Compra',
        description: 'Gestión de órdenes de compra y recepción de mercadería'
      })
    },
    returns: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Devoluciones',
        description: 'Sistema de devoluciones y reembolsos'
      })
    },
    advanced_reports: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Reportes Avanzados',
        description: 'Reportes de rentabilidad, rotación y análisis de productos'
      })
    },
    expenses: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Control de Gastos',
        description: 'Registro y seguimiento de gastos operacionales'
      })
    },
    suppliers: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Gestión de Proveedores',
        description: 'Administración de proveedores y compras'
      })
    },
    multiple_users: {
      type: moduleSchema,
      default: () => ({
        enabled: true,
        name: 'Múltiples Usuarios',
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
    }
  },
  
  // Información de la licencia
  licenseKey: {
    type: String,
    required: true,
    unique: true,
    default: () => generateLicenseKey()
  },
  
  installedBy: {
    type: String,
    required: true,
    default: 'SuperAdmin'
  },
  
  installedAt: {
    type: Date,
    default: Date.now
  },
  
  clientName: {
    type: String,
    trim: true,
    default: ''
  },
  
  expiresAt: {
    type: Date,
    default: null // null = sin expiración
  },
  
  // Solo debe existir una configuración
  isActive: {
    type: Boolean,
    default: true
  },
  
  notes: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true
});

// Generar clave de licencia única
function generateLicenseKey() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const segments = 4;
  const segmentLength = 4;
  
  let key = '';
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < segmentLength; j++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (i < segments - 1) key += '-';
  }
  
  return key;
}

// Método para verificar si un módulo está habilitado
licenseConfigSchema.methods.isModuleEnabled = function(moduleName) {
  return this.modules[moduleName]?.enabled || false;
};

// Método estático para obtener la configuración activa
licenseConfigSchema.statics.getActiveLicense = async function() {
  let license = await this.findOne({ isActive: true });
  
  // Si no existe, crear una por defecto
  if (!license) {
    license = await this.create({
      installedBy: 'SuperAdmin',
      clientName: 'Instalación por defecto',
      isActive: true
    });
  }
  
  return license;
};

// Asegurar que solo exista una configuración activa
licenseConfigSchema.index({ isActive: 1 }, { 
  unique: true, 
  partialFilterExpression: { isActive: true } 
});

module.exports = mongoose.model('LicenseConfig', licenseConfigSchema);

const mongoose = require('mongoose');
const { validarRut } = require('../utils/rutValidator');

const businessSettingsSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    default: null,
    index: true
  },
  // Información de la empresa
  businessName: {
    type: String,
    required: true,
    trim: true
  },
  rut: {
    type: String,
    required: true,
    trim: true,
    validate: {
      validator: validarRut,
      message: 'RUT inválido'
    }
  },
  giro: {
    type: String,
    trim: true,
    default: ''
  },
  // Dirección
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
  region: {
    type: String,
    trim: true,
    default: ''
  },
  // Contacto
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    default: ''
  },
  website: {
    type: String,
    trim: true,
    default: ''
  },
  // Configuración de documentos
  ticketFooter: {
    type: String,
    trim: true,
    default: '¡Gracias por su compra!'
  },
  showLogoOnTickets: {
    type: Boolean,
    default: true
  },
  // IVA
  taxRate: {
    type: Number,
    default: 19,
    min: 0,
    max: 100
  },
  // Orden del sidebar (array de keys)
  sidebarOrder: {
    type: [String],
    default: []
  },
  // Solo debe haber una configuración
  isActive: {
    type: Boolean,
    default: true
  },
  // Configuración de políticas
  returnPolicyDays: {
    type: Number,
    default: 30,
    min: 1,
    max: 365
  }
}, {
  timestamps: true
});

// Asegurar que solo exista una configuración activa
businessSettingsSchema.index({ isActive: 1 }, { unique: true, partialFilterExpression: { isActive: true } });

module.exports = mongoose.model('BusinessSettings', businessSettingsSchema);

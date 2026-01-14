const mongoose = require('mongoose');

const CashRegisterSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },
  // Estado de la caja
  status: {
    type: String,
    enum: ['ABIERTA', 'CERRADA'],
    default: 'ABIERTA'
  },

  // Cajero que abre/cierra
  cashierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Apertura
  openingDate: {
    type: Date,
    default: Date.now
  },
  openingAmount: {
    type: Number,
    required: true,
    min: 0
  },

  // Cierre
  closingDate: {
    type: Date
  },
  closingAmount: {
    type: Number,
    default: 0
  },

  // Calculado del sistema
  expectedAmount: {
    type: Number,
    default: 0
  },

  // Diferencia (cierre - esperado)
  difference: {
    type: Number,
    default: 0
  },

  // Ventas realizadas en esta caja
  totalSales: {
    type: Number,
    default: 0
  },
  salesCount: {
    type: Number,
    default: 0
  },

  // Desglose por método de pago
  paymentBreakdown: {
    efectivo: { type: Number, default: 0 },
    debito: { type: Number, default: 0 },
    credito: { type: Number, default: 0 },
    transferencia: { type: Number, default: 0 }
  },

  // Notas/observaciones del cierre
  notes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Índices
CashRegisterSchema.index({ cashierId: 1 });
CashRegisterSchema.index({ status: 1 });
CashRegisterSchema.index({ openingDate: -1 });

module.exports = mongoose.model('CashRegister', CashRegisterSchema);

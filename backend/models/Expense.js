const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Servicios', 'Arriendo', 'Sueldos', 'Mercadería', 'Mantenimiento', 'Otros']
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  cashRegisterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CashRegister',
    default: null
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  receipt: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Índices para consultas frecuentes
expenseSchema.index({ date: -1 });
expenseSchema.index({ category: 1 });
expenseSchema.index({ cashRegisterId: 1 });

module.exports = mongoose.model('Expense', expenseSchema);

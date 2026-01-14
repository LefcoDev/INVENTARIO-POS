const mongoose = require('mongoose');

const returnItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  unitPrice: {
    type: Number,
    required: true
  },
  subtotal: {
    type: Number,
    required: true
  }
});

const returnSchema = new mongoose.Schema({  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },  saleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Sale',
    required: true
  },
  returnType: {
    type: String,
    enum: ['TOTAL', 'PARTIAL'],
    required: true
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  items: [returnItemSchema],
  refundAmount: {
    type: Number,
    required: true,
    min: 0
  },
  refundMethod: {
    type: String,
    enum: ['EFECTIVO', 'TRANSFERENCIA', 'NOTA_CREDITO'],
    default: 'EFECTIVO'
  },
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING'
  },
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  approvalDate: {
    type: Date,
    default: null
  },
  rejectionReason: {
    type: String,
    default: null
  },
  stockRestored: {
    type: Boolean,
    default: false
  },
  wasteType: {
    type: String,
    enum: ['RESTORE', 'WASTE'],
    default: 'RESTORE'
  },
  wasteReason: {
    type: String,
    trim: true
  },
  wastePhoto: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Índices para consultas frecuentes
returnSchema.index({ saleId: 1 });
returnSchema.index({ status: 1 });
returnSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Return', returnSchema);

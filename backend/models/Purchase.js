const mongoose = require('mongoose');

const purchaseItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  sku: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  unitCost: {
    type: Number,
    required: true,
    min: 0
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0
  }
});

const purchaseSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },
  purchaseNumber: {
    type: String,
    unique: true,
    sparse: true
  },
  supplierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier',
    required: true
  },
  supplierName: {
    type: String,
    required: true
  },
  items: [purchaseItemSchema],
  subtotal: {
    type: Number,
    required: true,
    min: 0
  },
  tax: {
    type: Number,
    default: 0,
    min: 0
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  invoiceNumber: {
    type: String,
    trim: true
  },
  paymentStatus: {
    type: String,
    enum: ['PENDIENTE', 'PAGADO', 'PARCIAL'],
    default: 'PENDIENTE'
  },
  paymentMethod: {
    type: String,
    enum: ['EFECTIVO', 'TRANSFERENCIA', 'CHEQUE', 'CREDITO'],
    default: 'EFECTIVO'
  },
  paidAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  dueDate: {
    type: Date
  },
  notes: {
    type: String,
    trim: true
  },
  receivedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  stockUpdated: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Generar número de compra automático
purchaseSchema.pre('save', async function(next) {
  if (!this.purchaseNumber) {
    try {
      const count = await this.constructor.countDocuments();
      const timestamp = Date.now();
      this.purchaseNumber = `CMP-${timestamp}-${String(count + 1).padStart(6, '0')}`;
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

// Índices
purchaseSchema.index({ supplierId: 1 });
purchaseSchema.index({ createdAt: -1 });
purchaseSchema.index({ paymentStatus: 1 });
purchaseSchema.index({ supplierId: 1, paymentStatus: 1 });
purchaseSchema.index({ invoiceNumber: 1 }, { sparse: true });

module.exports = mongoose.model('Purchase', purchaseSchema);

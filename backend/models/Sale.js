const mongoose = require('mongoose');

const SaleSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },
  ticketId: {
    type: String,
    unique: true,
    index: true
  },
  cashierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cashRegisterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CashRegister',
    default: null
  },
  items: [{
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    name: {
      type: String,
      required: true
    },
    sku: {
      type: String,
      required: true
    },
    qty: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    discount: {
      type: {
        type: String,
        enum: ['PERCENT', 'FIXED', 'NONE'],
        default: 'NONE'
      },
      value: {
        type: Number,
        default: 0
      },
      amount: {
        type: Number,
        default: 0
      }
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    }
  }],
  subtotalBeforeDiscount: {
    type: Number,
    default: 0
  },
  generalDiscount: {
    type: {
      type: String,
      enum: ['PERCENT', 'FIXED', 'NONE'],
      default: 'NONE'
    },
    value: {
      type: Number,
      default: 0
    },
    amount: {
      type: Number,
      default: 0
    }
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['EFECTIVO', 'DEBITO', 'CREDITO', 'TRANSFERENCIA'],
    required: true
  },
  amountPaid: {
    type: Number,
    min: 0
  },
  change: {
    type: Number,
    default: 0
  },
  date: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['COMPLETED', 'RETURNED', 'PARTIALLY_RETURNED', 'ANULADA'],
    default: 'COMPLETED'
  },
  returnedAmount: {
    type: Number,
    default: 0
  },
  hasReturns: {
    type: Boolean,
    default: false
  },
  cancellationReason: {
    type: String,
    default: null
  },
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  cancelledAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Índices para reportes
SaleSchema.index({ date: -1 });
SaleSchema.index({ cashierId: 1 });
SaleSchema.index({ ticketId: 1 }, { unique: true });
SaleSchema.index({ cashierId: 1, date: -1 });
SaleSchema.index({ paymentMethod: 1, date: -1 });
SaleSchema.index({ status: 1, createdAt: -1 });

// Generación de ticketId automático
SaleSchema.pre('save', async function(next) {
  if (!this.ticketId) {
    // Usar la sesión si está disponible
    const session = this.$session();
    const count = await mongoose.model('Sale').countDocuments({}, session ? { session } : {});
    this.ticketId = `TKT-${Date.now()}-${(count + 1).toString().padStart(6, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Sale', SaleSchema);

const mongoose = require('mongoose');

const StockMovementSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['ENTRADA', 'SALIDA', 'AJUSTE', 'VENTA', 'DEVOLUCION', 'INICIAL', 'TRANSFERENCIA'],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    previousStock: {
      type: Number,
      required: true,
    },
    newStock: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    reference: {
      type: String, // ID de venta, compra, etc.
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Índices para consultas rápidas
StockMovementSchema.index({ product: 1, createdAt: -1 });
StockMovementSchema.index({ type: 1 });
StockMovementSchema.index({ createdAt: -1 });

module.exports = mongoose.model('StockMovement', StockMovementSchema);

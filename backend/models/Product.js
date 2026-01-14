const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: [true, 'El nombre es obligatorio'],
    trim: true,
    maxlength: 200
  },
  sku: {
    type: String,
    required: [true, 'El SKU es obligatorio'],
    unique: true,
    trim: true,
    uppercase: true,
    index: true
  },
  category: {
    type: String,
    required: [true, 'La categoría es obligatoria'],
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'El precio es obligatorio'],
    min: [0, 'El precio no puede ser negativo']
  },
  cost: {
    type: Number,
    required: [true, 'El costo es obligatorio'],
    min: [0, 'El costo no puede ser negativo']
  },
  stock: {
    type: Number,
    required: true,
    default: 0,
    min: [0, 'El stock no puede ser negativo']
  },
  minStock: {
    type: Number,
    default: 5,
    min: [0, 'El stock mínimo no puede ser negativo']
  },
  location: {
    type: String,
    enum: ['TIENDA', 'BODEGA', 'TODAS'],
    default: 'TIENDA',
    trim: true
  },
  image: {
    type: String,
    trim: true
  },
  barcode: {
    type: String,
    trim: true,
    index: true
  },
  altBarcodes: {
    type: [String],
    default: [],
    index: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  priceIncludesIVA: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Índices para búsqueda rápida
ProductSchema.index({ name: 'text' });
ProductSchema.index({ category: 1 });
ProductSchema.index({ isActive: 1 });
ProductSchema.index({ location: 1 });
ProductSchema.index({ category: 1, isActive: 1 });
ProductSchema.index({ barcode: 1 }, { sparse: true });
ProductSchema.index({ altBarcodes: 1 }, { sparse: true });

// Virtual para verificar stock bajo
ProductSchema.virtual('isLowStock').get(function() {
  return this.stock <= this.minStock;
});

// Virtuals para cálculos de IVA
ProductSchema.virtual('priceWithoutIVA').get(function() {
  if (this.priceIncludesIVA) {
    return Math.round(this.price / 1.19);
  }
  return this.price;
});

ProductSchema.virtual('ivaAmount').get(function() {
  if (this.priceIncludesIVA) {
    return Math.round(this.price - (this.price / 1.19));
  }
  return Math.round(this.price * 0.19);
});

// Asegurar que los virtuals se incluyan en JSON
ProductSchema.set('toJSON', { virtuals: true });
ProductSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', ProductSchema);

const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'El nombre es obligatorio'],
    trim: true,
    maxlength: 100
  },
  fullName: {
    type: String,
    trim: true,
    maxlength: 100
  },
  email: {
    type: String,
    required: [true, 'El email es obligatorio'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Email inválido'],
    index: true
  },
  password: {
    type: String,
    required: [true, 'La contraseña es obligatoria'],
    minlength: 6
  },
  role: {
    type: String,
    enum: ['superadmin', 'admin', 'cajero'],
    default: 'cajero'
  },
  // Tenant al que pertenece el usuario (null para superadmin)
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    default: null,
    index: true
  },
  // Panels/permissions: list of allowed sidebar panel keys
  panels: {
    type: [String],
    default: []
  },
  securityPassword: {
    type: String,
    required: false,
    minlength: 4,
    select: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: Date
}, {
  timestamps: true
});

// Hook pre-save para asegurar que fullName esté definido
UserSchema.pre('save', function(next) {
  if (!this.fullName && this.name) {
    this.fullName = this.name;
  }
  next();
});

// No devolver password en queries
UserSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  }
});

module.exports = mongoose.model('User', UserSchema);

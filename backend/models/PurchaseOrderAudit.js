const mongoose = require('mongoose');

const auditSchema = new mongoose.Schema({
  purchaseOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, enum: ['UPDATE','RECEIVE','CREATE','CANCEL'], required: true },
  before: { type: Object },
  after: { type: Object },
  changes: { type: Array, default: [] },
}, { timestamps: true });

module.exports = mongoose.model('PurchaseOrderAudit', auditSchema);

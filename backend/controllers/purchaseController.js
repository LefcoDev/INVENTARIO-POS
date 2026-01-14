const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const StockMovement = require('../models/StockMovement');
const logger = require('../utils/logger');

// @desc    Obtener todas las compras
// @route   GET /api/purchases
// @access  Private
exports.getPurchases = async (req, res) => {
  try {
    const { search, paymentStatus, startDate, endDate, supplierId, limit = 50, page = 1 } = req.query;
    
    const query = {};
    
    if (search) {
      query.$or = [
        { purchaseNumber: { $regex: search, $options: 'i' } },
        { supplierName: { $regex: search, $options: 'i' } },
        { invoiceNumber: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (paymentStatus) {
      query.paymentStatus = paymentStatus;
    }
    
    if (supplierId) {
      query.supplierId = supplierId;
    }
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }
    
    const purchases = await Purchase.find(query)
      .populate('supplierId', 'name')
      .populate('receivedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Purchase.countDocuments(query);
    
    res.json({
      purchases,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    logger.error('Error al obtener compras', { error: error.message });
    res.status(500).json({ message: 'Error al obtener compras', error: error.message });
  }
};

// @desc    Obtener una compra por ID
// @route   GET /api/purchases/:id
// @access  Private
exports.getPurchaseById = async (req, res) => {
  try {
    const purchase = await Purchase.findById(req.params.id)
      .populate('supplierId')
      .populate('receivedBy', 'name email');
    
    if (!purchase) {
      return res.status(404).json({ message: 'Compra no encontrada' });
    }
    
    res.json(purchase);
  } catch (error) {
    console.error('Error al obtener compra:', error);
    res.status(500).json({ message: 'Error al obtener compra', error: error.message });
  }
};

// @desc    Crear nueva compra
// @route   POST /api/purchases
// @access  Private
exports.createPurchase = async (req, res) => {
  try {
    const { supplierId, items, tax, invoiceNumber, paymentMethod, paymentStatus, paidAmount, dueDate, notes } = req.body;
    
    // Validar proveedor
    const supplier = await Supplier.findById(supplierId);
    if (!supplier) {
      return res.status(404).json({ message: 'Proveedor no encontrado' });
    }
    
    // Validar productos y calcular totales
    let subtotal = 0;
    const purchaseItems = [];
    
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `Producto ${item.productId} no encontrado` });
      }
      
      const itemSubtotal = item.quantity * item.unitCost;
      subtotal += itemSubtotal;
      
      purchaseItems.push({
        productId: product._id,
        productName: product.name,
        sku: product.sku,
        quantity: item.quantity,
        unitCost: item.unitCost,
        subtotal: itemSubtotal
      });
    }
    
    const total = subtotal + (tax || 0);
    
    // Crear compra
    const purchase = new Purchase({
      supplierId: supplier._id,
      supplierName: supplier.name,
      items: purchaseItems,
      subtotal,
      tax: tax || 0,
      total,
      invoiceNumber,
      paymentMethod: paymentMethod || 'EFECTIVO',
      paymentStatus: paymentStatus || 'PENDIENTE',
      paidAmount: paidAmount || 0,
      dueDate,
      notes,
      receivedBy: req.user.userId
    });
    
    await purchase.save();
    
    // Actualizar stock de productos
    for (const item of purchaseItems) {
      await Product.findByIdAndUpdate(
        item.productId,
        { 
          $inc: { stock: item.quantity },
          cost: item.unitCost // Actualizar costo del producto
        }
      );
    }
    
    purchase.stockUpdated = true;
    await purchase.save();
    
    res.status(201).json({
      message: 'Compra registrada exitosamente',
      purchase
    });
  } catch (error) {
    console.error('Error al crear compra:', error);
    res.status(500).json({ message: 'Error al crear compra', error: error.message });
  }
};

// @desc    Actualizar estado de pago
// @route   PUT /api/purchases/:id/payment
// @access  Private
exports.updatePaymentStatus = async (req, res) => {
  try {
    const { paidAmount, paymentStatus, paymentMethod } = req.body;
    
    const purchase = await Purchase.findById(req.params.id);
    if (!purchase) {
      return res.status(404).json({ message: 'Compra no encontrada' });
    }
    
    if (paidAmount !== undefined) {
      purchase.paidAmount = paidAmount;
    }
    
    if (paymentStatus) {
      purchase.paymentStatus = paymentStatus;
    }
    
    if (paymentMethod) {
      purchase.paymentMethod = paymentMethod;
    }
    
    await purchase.save();
    
    res.json({
      message: 'Estado de pago actualizado',
      purchase
    });
  } catch (error) {
    console.error('Error al actualizar pago:', error);
    res.status(500).json({ message: 'Error al actualizar pago', error: error.message });
  }
};

// @desc    Obtener estadísticas de compras
// @route   GET /api/purchases/stats
// @access  Private
exports.getPurchaseStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const query = {};
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }
    
    const stats = await Purchase.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalPurchases: { $sum: 1 },
          totalAmount: { $sum: '$total' },
          totalPaid: { $sum: '$paidAmount' },
          pending: {
            $sum: {
              $cond: [{ $eq: ['$paymentStatus', 'PENDIENTE'] }, 1, 0]
            }
          },
          pendingAmount: {
            $sum: {
              $cond: [
                { $eq: ['$paymentStatus', 'PENDIENTE'] },
                { $subtract: ['$total', '$paidAmount'] },
                0
              ]
            }
          }
        }
      }
    ]);
    
    res.json(stats[0] || {
      totalPurchases: 0,
      totalAmount: 0,
      totalPaid: 0,
      pending: 0,
      pendingAmount: 0
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ message: 'Error al obtener estadísticas', error: error.message });
  }
};

// ---------------------- Purchase Order suggestions & drafts ----------------------
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseOrderAudit = require('../models/PurchaseOrderAudit');
const socketEvents = require('../utils/socketEvents');

// Sugerir POs simples: para productos con stock < minStock, sugerir qty = minStock*2 - stock
exports.suggestPOs = async (req, res) => {
  try {
    const products = await Product.find({ isActive: true }).select('name sku stock minStock');
    const suggestions = products
      .filter(p => (p.minStock || 0) > 0 && p.stock < (p.minStock || 0))
      .map(p => ({
        productId: p._id,
        sku: p.sku,
        name: p.name,
        currentStock: p.stock,
        minStock: p.minStock || 0,
        suggestedQty: Math.max((p.minStock || 0) * 2 - p.stock, 1)
      }));

    res.json({ suggestions, count: suggestions.length });
  } catch (err) {
    console.error('Error generating PO suggestions', err);
    res.status(500).json({ message: 'Error al generar sugerencias', error: err.message });
  }
};

// Crear PO draft (PurchaseOrder)
exports.createPODraft = async (req, res) => {
  try {
    const { supplierId, items = [], notes } = req.body;
        if (!supplierId) return res.status(400).json({ message: 'supplierId es requerido' });
        if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'items es requerido' });

    const supplier = await Supplier.findById(supplierId);
    if (!supplier) return res.status(404).json({ message: 'Proveedor no encontrado' });

    const poItems = [];
    let total = 0;
    for (const it of items) {
      const product = await Product.findById(it.productId);
      if (!product) continue;
      const unitCost = it.unitCost !== undefined ? it.unitCost : product.cost || 0;
      const qty = it.quantity || 0;
      poItems.push({ product: product._id, sku: product.sku, name: product.name, quantity: qty, unitCost });
      total += unitCost * qty;
    }

    const po = await PurchaseOrder.create({ 
      supplier: supplier._id, 
      items: poItems, 
      total, 
      notes, 
      createdBy: req.user && req.user.userId,
      tenantId: req.user && req.user.tenantId
    });

    // Emitir evento de socket
    const populatedPO = await PurchaseOrder.findById(po._id).populate('supplier', 'name');
    socketEvents.emitPurchaseOrderCreated(populatedPO);

    res.status(201).json({ message: 'PO draft created', po: populatedPO });
  } catch (err) {
    console.error('Error creating PO draft', err);
    res.status(500).json({ message: 'Error creando PO', error: err.message });
  }
};

// Recibir PO (soporta recepción parcial con body.receivedItems)
// body.receivedItems = [{ productId, quantity }]
exports.receivePOById = async (req, res) => {
  try {
    const { id } = req.params;
    const { receivedItems } = req.body || {};
    const po = await PurchaseOrder.findById(id).populate('items.product');
    if (!po) return res.status(404).json({ message: 'PO not found' });
    if (po.status === 'RECEIVED') return res.status(400).json({ message: 'PO already received' });

    // build map of received quantities if provided
    const receivedMap = {};
    if (Array.isArray(receivedItems)) {
      for (const r of receivedItems) {
        if (!r || !r.productId) continue;
        const pid = String(r.productId);
        const q = Number(r.quantity || 0);
        if (q > 0) receivedMap[pid] = (receivedMap[pid] || 0) + q;
      }
    }

    let anyReceived = false;
    for (const it of po.items) {
      const pid = String(it.product || it.productId || it._id);
      const product = await Product.findById(it.product);
      if (!product) continue;

      const alreadyReceived = Number(it.receivedQuantity || 0);
      // determine how much to receive now
      let toReceive = 0;
      if (Object.keys(receivedMap).length > 0) {
        const requested = Number(receivedMap[pid] || 0);
        toReceive = Math.max(0, Math.min(requested, (Number(it.quantity || 0) - alreadyReceived)));
      } else {
        // no specific quantities provided -> receive remaining
        toReceive = Math.max(0, Number(it.quantity || 0) - alreadyReceived);
      }

      if (toReceive <= 0) continue;
      anyReceived = true;

      const previous = product.stock || 0;
      product.stock = previous + toReceive;
      await product.save();

      // update item receivedQuantity
      it.receivedQuantity = alreadyReceived + toReceive;

      // create stock movement record
      try {
        await StockMovement.create({
          product: product._id,
          type: 'ENTRADA',
          quantity: toReceive,
          previousStock: previous,
          newStock: product.stock,
          reason: `Recepción PO ${po._id}`,
          user: req.user && req.user.userId,
          tenantId: req.user && req.user.tenantId
        });
      } catch (err) {
        console.warn('Failed to create StockMovement for received PO:', err.message);
      }
    }

    // determine final status
    if (!anyReceived) return res.status(400).json({ message: 'No quantities to receive' });

    const fullyReceived = po.items.every(it => Number(it.receivedQuantity || 0) >= Number(it.quantity || 0));
    po.status = fullyReceived ? 'RECEIVED' : 'OPEN';
    if (fullyReceived) po.receivedAt = new Date();

    await po.save();

    // Emitir evento de socket
    const populatedPO = await PurchaseOrder.findById(po._id).populate('supplier', 'name');
    socketEvents.emitPurchaseOrderReceived(populatedPO);

    res.json({ message: 'PO reception processed', po: populatedPO });
  } catch (err) {
    console.error('Error receiving PO', err);
    res.status(500).json({ message: 'Error al recibir PO', error: err.message });
  }
};

// List POs with optional status filter
exports.listPOs = async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    const query = {};
    if (status) query.status = status;
    const pos = await PurchaseOrder.find(query)
      .populate('supplier', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    const total = await PurchaseOrder.countDocuments(query);
    res.json({ pos, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    console.error('Error listing POs', err);
    res.status(500).json({ message: 'Error al listar POs', error: err.message });
  }
};

// Get PO by id
exports.getPOById = async (req, res) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id).populate('supplier').populate('items.product');
    if (!po) return res.status(404).json({ message: 'PO not found' });
    res.json({ po });
  } catch (err) {
    console.error('Error getting PO', err);
    res.status(500).json({ message: 'Error al obtener PO', error: err.message });
  }
};

// Update PO: modify items, notes or status (disallow editing RECEIVED)
exports.updatePO = async (req, res) => {
  try {
    const { id } = req.params;
    const { items = [], notes, status } = req.body;

    const po = await PurchaseOrder.findById(id);
    if (!po) return res.status(404).json({ message: 'PO not found' });
    if (po.status === 'RECEIVED') return res.status(400).json({ message: 'Cannot edit a received PO' });

    // capture snapshot before changes for audit
    const before = po.toObject();

    // Validate items array
    if (items && !Array.isArray(items)) return res.status(400).json({ message: 'items debe ser un arreglo' });

    // Build new items, validating product existence
    const newItems = [];
    let total = 0;
    for (const it of items) {
      if (!it.productId) continue;
      const product = await Product.findById(it.productId);
      if (!product) continue; // skip invalid
      const quantity = Number(it.quantity || 0);
      const unitCost = Number(it.unitCost || product.cost || 0);
      if (quantity <= 0) return res.status(400).json({ message: 'Cantidad debe ser mayor que 0' });
      newItems.push({ product: product._id, sku: product.sku, name: product.name, quantity, unitCost });
      total += quantity * unitCost;
    }

    if (newItems.length > 0) {
      po.items = newItems;
      po.total = total;
    }

    if (notes !== undefined) po.notes = notes;
    if (status && ['DRAFT', 'OPEN', 'RECEIVED', 'CANCELLED'].includes(status)) po.status = status;

    await po.save();

    // build simple diff for audit
    const after = po.toObject();
    const changes = [];
    if (JSON.stringify(before.items) !== JSON.stringify(after.items)) changes.push({ field: 'items', before: before.items, after: after.items });
    if (before.notes !== after.notes) changes.push({ field: 'notes', before: before.notes, after: after.notes });
    if (before.status !== after.status) changes.push({ field: 'status', before: before.status, after: after.status });

    try {
      await PurchaseOrderAudit.create({ purchaseOrder: po._id, user: req.user && req.user.userId, action: 'UPDATE', before, after, changes });
    } catch (auditErr) {
      console.warn('Failed to write PO audit:', auditErr.message);
    }

    res.json({ message: 'PO actualizado', po });
  } catch (err) {
    console.error('Error updating PO', err);
    res.status(500).json({ message: 'Error al actualizar PO', error: err.message });
  }
};

// Get audits for a PO
exports.getPOAudits = async (req, res) => {
  try {
    const { id } = req.params;
    const audits = await PurchaseOrderAudit.find({ purchaseOrder: id }).populate('user', 'name email').sort({ createdAt: -1 }).limit(100);
    res.json({ audits });
  } catch (err) {
    console.error('Error getting PO audits', err);
    res.status(500).json({ message: 'Error al obtener auditoría', error: err.message });
  }
};

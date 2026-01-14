const Sale = require('../models/Sale');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const socketEvents = require('../utils/socketEvents');
const mongoose = require('mongoose');
const logger = require('../utils/logger');

// @desc    Crear nueva venta (sin transacciones para MongoDB local)
// @route   POST /api/sales
// @access  Private
const createSale = async (req, res) => {
  try {
    const { items, paymentMethod, amountPaid, generalDiscount } = req.body;

    logger.debug('Datos de venta recibidos', { 
      itemsCount: items?.length, 
      paymentMethod, 
      userId: req.user?.userId 
    });

    // Validaciones
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'La venta debe tener al menos un producto' });
    }

    if (!paymentMethod) {
      return res.status(400).json({ message: 'Método de pago requerido' });
    }

    // Verificar stock y preparar items — cálculos autoritativos basados en DB
    const saleItems = [];
    let totalAmount = 0;
    let subtotalBeforeDiscount = 0;
    const updatedProducts = []; // track successful stock updates for potential rollback

    for (const item of items) {
      const product = await Product.findById(item.productId);

      if (!product) {
        return res.status(404).json({ message: `Producto ${item.productId} no encontrado` });
      }

      if (!product.isActive) {
        return res.status(400).json({ message: `Producto ${product.name} no está activo` });
      }

      const qty = Number(item.qty || 0);
      if (qty <= 0) return res.status(400).json({ message: `Cantidad inválida para ${product.name}` });

      // calcular montos usando precio desde BD
      const baseSubtotal = Math.round(product.price * qty);
      let discountAmount = 0;
      const discount = item.discount || { type: 'NONE', value: 0, amount: 0 };
      if (discount && discount.type !== 'NONE') {
        if (discount.type === 'PERCENT') {
          discountAmount = Math.round((baseSubtotal * Number(discount.value || 0)) / 100);
        } else if (discount.type === 'FIXED') {
          discountAmount = Math.round(Number(discount.value || 0));
        }
      }

      const subtotal = Math.max(0, baseSubtotal - discountAmount);
      subtotalBeforeDiscount += baseSubtotal;

      saleItems.push({
        productId: product._id,
        name: product.name,
        sku: product.sku,
        qty,
        price: Math.round(product.price),
        discount: { type: discount.type || 'NONE', value: Number(discount.value || 0), amount: discountAmount },
        subtotal
      });

      totalAmount += subtotal;

      // Intentar decrementar stock de forma atómica (evitar oversell)
      const updated = await Product.findOneAndUpdate(
        { _id: product._id, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: false }
      );

      if (!updated) {
        // rollback any previous updates
        for (const u of updatedProducts) {
          try {
            await Product.findByIdAndUpdate(u.id, { $inc: { stock: u.qty } });
          } catch (rbErr) {
            logger.error('Error en rollback de stock', { productId: u.id, error: rbErr.message });
          }
        }
        return res.status(400).json({ message: `Stock insuficiente para ${product.name}` });
      }

      // record previous stock for movement (updated is document before decrement)
      updatedProducts.push({ id: product._id, qty, previousStock: updated.stock, newStock: updated.stock - qty });
    }

    // Aplicar descuento general (autoritativo)
    let generalDiscountAmount = 0;
    let generalDiscountData = { type: 'NONE', value: 0, amount: 0 };
    if (generalDiscount && generalDiscount.type !== 'NONE') {
      if (generalDiscount.type === 'PERCENT') {
        generalDiscountAmount = Math.round((totalAmount * Number(generalDiscount.value || 0)) / 100);
      } else if (generalDiscount.type === 'FIXED') {
        generalDiscountAmount = Math.round(Number(generalDiscount.value || 0));
      }
      generalDiscountData = {
        type: generalDiscount.type,
        value: Number(generalDiscount.value || 0),
        amount: generalDiscountAmount
      };
      totalAmount = Math.max(0, totalAmount - generalDiscountAmount);
    }

    // Calcular vuelto si es efectivo
    let change = 0;
    if (paymentMethod === 'EFECTIVO') {
      const paid = Number(amountPaid || 0);
      if (paid < totalAmount) {
        // rollback stock updates
        for (const u of updatedProducts) {
          try { await Product.findByIdAndUpdate(u.id, { $inc: { stock: u.qty } }); } catch (rbErr) { logger.error('Error en rollback de pago', { error: rbErr.message }); }
        }
        return res.status(400).json({ message: 'Monto recibido insuficiente' });
      }
      change = Math.round(paid - totalAmount);
    }

    // Obtener caja activa
    const CashRegister = require('../models/CashRegister');
    const activeCash = await CashRegister.findOne({ status: 'ABIERTA' });

    // Crear venta
    logger.debug('Creando venta', {
      cashierId: req.user.userId,
      itemsCount: saleItems.length,
      totalAmount,
      paymentMethod,
      cashRegisterId: activeCash?._id
    });
    const sale = new Sale({
      cashierId: req.user.userId,
      cashRegisterId: activeCash?._id,
      items: saleItems,
      subtotalBeforeDiscount,
      generalDiscount: generalDiscountData,
      totalAmount,
      paymentMethod,
      amountPaid: paymentMethod === 'EFECTIVO' ? Number(amountPaid) : totalAmount,
      change,
      tenantId: req.user.tenantId
    });

    await sale.save();

    // Crear movimientos de stock referenciando la venta
    try {
      for (const u of updatedProducts) {
        await StockMovement.create({
          product: u.id,
          type: 'VENTA',
          quantity: u.qty,
          previousStock: u.previousStock,
          newStock: u.newStock,
          reason: `Venta ${sale._id}`,
          reference: String(sale._id),
          user: req.user.userId,
          tenantId: req.user.tenantId
        });
      }
    } catch (mvErr) {
      logger.warn('No se pudieron crear movimientos de stock', { error: mvErr.message });
    }

    // Emitir evento de socket
    socketEvents.emitSaleCreated(sale);

    res.status(201).json({ message: 'Venta registrada exitosamente', sale });
  } catch (error) {
    logger.error('Error al crear venta', { error: error.message, stack: error.stack });
    res.status(500).json({ message: 'Error al registrar venta', error: error.message });
  }
};

// @desc    Obtener todas las ventas con filtros
// @route   GET /api/sales
// @access  Private
const getSales = async (req, res) => {
  try {
    const { startDate, endDate, paymentMethod, cashierId } = req.query;

    // Construir filtros
    const filters = {};

    if (startDate && endDate) {
      filters.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    if (paymentMethod) {
      filters.paymentMethod = paymentMethod;
    }

    if (cashierId) {
      filters.cashierId = cashierId;
    }

    const sales = await Sale.find(filters)
      .populate('cashierId', 'fullName email')
      .sort({ createdAt: -1 });

    res.json({ sales });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener ventas', error: error.message });
  }
};

// @desc    Obtener venta por ID
// @route   GET /api/sales/:id
// @access  Private
const getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('cashierId', 'fullName email');

    if (!sale) {
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    res.json(sale);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener venta', error: error.message });
  }
};

// @desc    Obtener venta por número de ticket
// @route   GET /api/sales/ticket/:ticketId
// @access  Private
const getSaleByTicketId = async (req, res) => {
  try {
    const sale = await Sale.findOne({ ticketId: req.params.ticketId })
      .populate('cashierId', 'fullName email');

    if (!sale) {
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    res.json(sale);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener venta', error: error.message });
  }
};

// @desc    Anular venta
// @route   PUT /api/sales/:id/void
// @access  Private (Admin)
const voidSale = async (req, res) => {
  try {
    const { reason } = req.body;
    const sale = await Sale.findById(req.params.id).populate('cashierId', 'fullName email');

    if (!sale) {
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    if (sale.status === 'ANULADA') {
      return res.status(400).json({ message: 'La venta ya está anulada' });
    }

    if (!reason) {
      return res.status(400).json({ message: 'Debe proporcionar una razón para la cancelación' });
    }

    // Devolver stock y crear movimientos
    for (const item of sale.items) {
      const product = await Product.findById(item.productId);
      if (product) {
        const previousStock = product.stock;
        product.stock += item.qty;
        await product.save();

        // Registrar movimiento de devolución por cancelación
        await StockMovement.create({
          product: product._id,
          type: 'DEVOLUCION',
          quantity: item.qty,
          previousStock: previousStock,
          newStock: product.stock,
          reason: `Cancelación de venta ${sale.ticketId}: ${reason}`,
          user: req.user.userId,
          tenantId: req.user.tenantId,
          tenantId: req.user.tenantId
        });
      }
    }

    sale.status = 'ANULADA';
    sale.cancellationReason = reason;
    sale.cancelledBy = req.user.userId;
    sale.cancelledAt = new Date();
    await sale.save();

    // Emitir evento de socket
    const populatedSale = await Sale.findById(sale._id).populate('cashierId', 'fullName email');
    socketEvents.emitSaleCancelled(populatedSale);

    res.json({ message: 'Venta anulada exitosamente', sale: populatedSale });
  } catch (error) {
    logger.error('Error al anular venta', { error: error.message });
    res.status(500).json({ message: 'Error al anular venta', error: error.message });
  }
};

module.exports = {
  createSale,
  getSales,
  getSaleById,
  getSaleByTicketId,
  voidSale
};

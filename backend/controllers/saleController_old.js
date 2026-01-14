const Sale = require('../models/Sale');
const Product = require('../models/Product');
const mongoose = require('mongoose');

// @desc    Crear nueva venta
// @route   POST /api/sales
// @access  Private
const createSale = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { items, paymentMethod, amountPaid } = req.body;

    console.log('Datos recibidos:', { items, paymentMethod, amountPaid, userId: req.user?.userId });

    // Validaciones
    if (!items || items.length === 0) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'La venta debe tener al menos un producto' });
    }

    if (!paymentMethod) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Método de pago requerido' });
    }

    // Verificar stock y preparar items
    const saleItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId).session(session);

      if (!product) {
        await session.abortTransaction();
        return res.status(404).json({ message: `Producto ${item.productId} no encontrado` });
      }

      if (!product.isActive) {
        await session.abortTransaction();
        return res.status(400).json({ message: `Producto ${product.name} no está activo` });
      }

      if (product.stock < item.qty) {
        await session.abortTransaction();
        return res.status(400).json({ 
          message: `Stock insuficiente para ${product.name}. Disponible: ${product.stock}` 
        });
      }

      // Decrementar stock
      product.stock -= item.qty;
      await product.save({ session });

      // Preparar item para la venta
      const subtotal = product.price * item.qty;
      saleItems.push({
        productId: product._id,
        name: product.name,
        sku: product.sku,
        qty: item.qty,
        price: product.price,
        subtotal
      });

      totalAmount += subtotal;
    }

    // Calcular vuelto si es efectivo
    let change = 0;
    if (paymentMethod === 'EFECTIVO') {
      if (!amountPaid || amountPaid < totalAmount) {
        await session.abortTransaction();
        return res.status(400).json({ message: 'Monto recibido insuficiente' });
      }
      change = amountPaid - totalAmount;
    }

    // Crear venta
    console.log('Intentando crear venta con datos:', {
      cashierId: req.user.userId,
      items: saleItems,
      totalAmount,
      paymentMethod,
      amountPaid: paymentMethod === 'EFECTIVO' ? amountPaid : totalAmount,
      change
    });

    const sale = await Sale.create([{
      cashierId: req.user.userId,
      items: saleItems,
      totalAmount,
      paymentMethod,
      amountPaid: paymentMethod === 'EFECTIVO' ? amountPaid : totalAmount,
      change
    }], { session });

    console.log('Venta creada exitosamente:', sale[0]);

    await session.commitTransaction();

    res.status(201).json({
      message: 'Venta registrada exitosamente',
      sale: sale[0]
    });
  } catch (error) {
    await session.abortTransaction();    console.error('Error al crear venta:', error);
    console.error('Stack trace:', error.stack);    res.status(500).json({ message: 'Error al registrar venta', error: error.message });
  } finally {
    session.endSession();
  }
};

// @desc    Obtener todas las ventas con filtros
// @route   GET /api/sales
// @access  Private
const getSales = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      startDate, 
      endDate, 
      cashierId, 
      paymentMethod 
    } = req.query;

    const query = {};

    // Filtro por rango de fechas
    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    // Filtro por cajero
    if (cashierId) {
      query.cashierId = cashierId;
    }

    // Filtro por método de pago
    if (paymentMethod) {
      query.paymentMethod = paymentMethod;
    }

    const sales = await Sale.find(query)
      .populate('cashierId', 'name email')
      .sort({ date: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Sale.countDocuments(query);

    res.json({
      sales,
      total: count,
      page: parseInt(page),
      pages: Math.ceil(count / limit)
    });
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
      .populate('cashierId', 'name email');

    if (!sale) {
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    res.json({ sale });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener venta', error: error.message });
  }
};

// @desc    Obtener venta por Ticket ID
// @route   GET /api/sales/ticket/:ticketId
// @access  Private
const getSaleByTicketId = async (req, res) => {
  try {
    const sale = await Sale.findOne({ ticketId: req.params.ticketId })
      .populate('cashierId', 'name email');

    if (!sale) {
      return res.status(404).json({ message: 'Ticket no encontrado' });
    }

    res.json({ sale });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener ticket', error: error.message });
  }
};

module.exports = {
  createSale,
  getSales,
  getSaleById,
  getSaleByTicketId
};

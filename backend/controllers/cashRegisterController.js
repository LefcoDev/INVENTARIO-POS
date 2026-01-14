const CashRegister = require('../models/CashRegister');
const Sale = require('../models/Sale');
const User = require('../models/User');
const socketEvents = require('../utils/socketEvents');
const bcrypt = require('bcryptjs');
const logger = require('../utils/logger');

// @desc    Abrir caja
// @route   POST /api/cash-register/open
// @access  Private
const openCashRegister = async (req, res) => {
  try {
    const { openingAmount, securityPassword } = req.body;

    // Validar contraseña de seguridad
    const user = await User.findById(req.user.userId).select('+securityPassword');
    
    if (user.securityPassword) {
      if (!securityPassword) {
        return res.status(401).json({ 
          message: 'Se requiere contraseña de seguridad para abrir caja' 
        });
      }
      
      const isValidPassword = await bcrypt.compare(securityPassword, user.securityPassword);
      if (!isValidPassword) {
        return res.status(401).json({ 
          message: 'Contraseña de seguridad incorrecta' 
        });
      }
    }

    // Verificar si hay una caja abierta
    const existingOpen = await CashRegister.findOne({ status: 'ABIERTA' });
    if (existingOpen) {
      return res.status(400).json({ 
        message: 'Ya existe una caja abierta. Debe cerrarla antes de abrir una nueva.' 
      });
    }

    // Crear nueva caja
    const cashRegister = new CashRegister({
      cashierId: req.user.userId,
      openingAmount: parseFloat(openingAmount),
      tenantId: req.user.tenantId
    });

    await cashRegister.save();

    // Emitir evento de socket
    const populatedCashRegister = await CashRegister.findById(cashRegister._id).populate('cashierId', 'name email');
    socketEvents.emitCashRegisterOpened(populatedCashRegister);

    res.status(201).json({
      message: 'Caja abierta exitosamente',
      cashRegister: populatedCashRegister
    });
  } catch (error) {
    logger.error('Error al abrir caja', { error: error.message, userId: req.user?.userId });
    res.status(500).json({ message: 'Error al abrir caja', error: error.message });
  }
};

// @desc    Cerrar caja
// @route   POST /api/cash-register/close
// @access  Private
const closeCashRegister = async (req, res) => {
  try {
    const { closingAmount, notes, securityPassword } = req.body;

    // Validar contraseña de seguridad
    const user = await User.findById(req.user.userId).select('+securityPassword');
    
    if (user.securityPassword) {
      if (!securityPassword) {
        return res.status(401).json({ 
          message: 'Se requiere contraseña de seguridad para cerrar caja' 
        });
      }
      
      const isValidPassword = await bcrypt.compare(securityPassword, user.securityPassword);
      if (!isValidPassword) {
        return res.status(401).json({ 
          message: 'Contraseña de seguridad incorrecta' 
        });
      }
    }

    // Buscar caja abierta
    const cashRegister = await CashRegister.findOne({ status: 'ABIERTA' });
    if (!cashRegister) {
      return res.status(404).json({ message: 'No hay caja abierta para cerrar' });
    }

    // Obtener ventas de esta caja
    const sales = await Sale.find({
      createdAt: { $gte: cashRegister.openingDate },
      status: 'COMPLETADA'
    });

    // Calcular totales
    let totalSales = 0;
    const paymentBreakdown = {
      efectivo: 0,
      debito: 0,
      credito: 0,
      transferencia: 0
    };

    sales.forEach(sale => {
      totalSales += sale.totalAmount;
      const method = sale.paymentMethod.toLowerCase();
      if (paymentBreakdown.hasOwnProperty(method)) {
        paymentBreakdown[method] += sale.totalAmount;
      }
    });

    // Calcular monto esperado (apertura + ventas en efectivo)
    const expectedAmount = cashRegister.openingAmount + paymentBreakdown.efectivo;
    const difference = parseFloat(closingAmount) - expectedAmount;

    // Actualizar caja
    cashRegister.status = 'CERRADA';
    cashRegister.closingDate = new Date();
    cashRegister.closingAmount = parseFloat(closingAmount);
    cashRegister.expectedAmount = expectedAmount;
    cashRegister.difference = difference;
    cashRegister.totalSales = totalSales;
    cashRegister.salesCount = sales.length;
    cashRegister.paymentBreakdown = paymentBreakdown;
    cashRegister.notes = notes || '';

    await cashRegister.save();

    // Emitir evento de socket
    const populatedCashRegister = await CashRegister.findById(cashRegister._id).populate('cashierId', 'name email');
    socketEvents.emitCashRegisterClosed(populatedCashRegister);

    res.json({
      message: 'Caja cerrada exitosamente',
      cashRegister: populatedCashRegister
    });
  } catch (error) {
    logger.error('Error al cerrar caja', { error: error.message, userId: req.user?.userId });
    res.status(500).json({ message: 'Error al cerrar caja', error: error.message });
  }
};

// @desc    Obtener caja activa
// @route   GET /api/cash-register/active
// @access  Private
const getActiveCashRegister = async (req, res) => {
  try {
    const cashRegister = await CashRegister.findOne({ status: 'ABIERTA' })
      .populate('cashierId', 'fullName email');

    if (!cashRegister) {
      return res.json({ cashRegister: null });
    }

    // Calcular ventas actuales
    const sales = await Sale.find({
      createdAt: { $gte: cashRegister.openingDate },
      status: 'COMPLETADA'
    });

    let totalSales = 0;
    const paymentBreakdown = {
      efectivo: 0,
      debito: 0,
      credito: 0,
      transferencia: 0
    };

    sales.forEach(sale => {
      totalSales += sale.totalAmount;
      const method = sale.paymentMethod.toLowerCase();
      if (paymentBreakdown.hasOwnProperty(method)) {
        paymentBreakdown[method] += sale.totalAmount;
      }
    });

    const expectedAmount = cashRegister.openingAmount + paymentBreakdown.efectivo;

    res.json({
      cashRegister: {
        ...cashRegister.toObject(),
        currentTotalSales: totalSales,
        currentSalesCount: sales.length,
        currentPaymentBreakdown: paymentBreakdown,
        currentExpectedAmount: expectedAmount
      }
    });
  } catch (error) {
    console.error('Error al obtener caja activa:', error);
    res.status(500).json({ message: 'Error al obtener caja activa', error: error.message });
  }
};

// @desc    Obtener historial de cajas
// @route   GET /api/cash-register/history
// @access  Private
const getCashRegisterHistory = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const filters = { status: 'CERRADA' };

    if (startDate && endDate) {
      filters.closingDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const cashRegisters = await CashRegister.find(filters)
      .populate('cashierId', 'fullName email')
      .sort({ closingDate: -1 });

    res.json({ cashRegisters });
  } catch (error) {
    console.error('Error al obtener historial:', error);
    res.status(500).json({ message: 'Error al obtener historial', error: error.message });
  }
};

module.exports = {
  openCashRegister,
  closeCashRegister,
  getActiveCashRegister,
  getCashRegisterHistory
};

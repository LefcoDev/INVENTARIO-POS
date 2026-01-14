const Return = require('../models/Return');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const BusinessSettings = require('../models/BusinessSettings');
const socketEvents = require('../utils/socketEvents');

// Crear una devolución
exports.createReturn = async (req, res) => {
  try {
    const { saleId, returnType, reason, items, refundAmount, refundMethod } = req.body;

    // Validaciones
    if (!saleId || !returnType || !reason || !items || items.length === 0) {
      return res.status(400).json({ 
        message: 'Todos los campos son obligatorios' 
      });
    }

    // Verificar que la venta existe
    const sale = await Sale.findById(saleId);
    if (!sale) {
      return res.status(404).json({ message: 'Venta no encontrada' });
    }

    // Verificar que la venta no esté completamente devuelta
    if (sale.status === 'RETURNED') {
      return res.status(400).json({ 
        message: 'Esta venta ya fue devuelta completamente' 
      });
    }

    // Validar límite de tiempo para devoluciones
    const settings = await BusinessSettings.findOne({ isActive: true });
    const maxDaysForReturn = settings?.returnPolicyDays || 30;
    
    const daysSinceSale = Math.floor(
      (Date.now() - new Date(sale.createdAt)) / (1000 * 60 * 60 * 24)
    );
    
    if (daysSinceSale > maxDaysForReturn) {
      return res.status(400).json({ 
        message: `No se pueden hacer devoluciones después de ${maxDaysForReturn} días` 
      });
    }

    // Validar que los productos de la devolución estén en la venta original
    for (const returnItem of items) {
      const saleItem = sale.items.find(
        item => item.productId.toString() === returnItem.productId
      );
      
      if (!saleItem) {
        return res.status(400).json({ 
          message: `El producto ${returnItem.productName} no está en esta venta` 
        });
      }

      if (returnItem.quantity > saleItem.qty) {
        return res.status(400).json({ 
          message: `La cantidad a devolver de ${returnItem.productName} excede la cantidad vendida` 
        });
      }
    }

    // Crear la devolución
    const returnDoc = new Return({
      saleId,
      returnType,
      reason,
      items,
      refundAmount: refundAmount || items.reduce((sum, item) => sum + item.subtotal, 0),
      refundMethod: refundMethod || 'EFECTIVO',
      status: 'PENDING'
    });

    await returnDoc.save();

    // Actualizar estado de la venta
    sale.hasReturns = true;
    await sale.save();

    // Emitir evento de socket para notificar al admin
    const populatedReturn = await Return.findById(returnDoc._id)
      .populate('saleId', 'ticketId totalAmount')
      .populate('requestedBy', 'name');
    socketEvents.emitReturnCreated(populatedReturn);

    res.status(201).json({
      message: 'Devolución creada exitosamente. Pendiente de aprobación.',
      return: returnDoc
    });
  } catch (error) {
    console.error('Error al crear devolución:', error);
    res.status(500).json({ 
      message: 'Error al crear la devolución', 
      error: error.message 
    });
  }
};

// Aprobar devolución
exports.approveReturn = async (req, res) => {
  try {
    const { id } = req.params;
    const { securityPassword, wasteType, wasteReason } = req.body;
    const wastePhoto = req.file ? req.file.filename : null;

    const returnDoc = await Return.findById(id);
    if (!returnDoc) {
      return res.status(404).json({ message: 'Devolución no encontrada' });
    }

    if (returnDoc.status !== 'PENDING') {
      return res.status(400).json({ 
        message: 'Solo se pueden aprobar devoluciones pendientes' 
      });
    }

    // Validar contraseña de seguridad
    const User = require('../models/User');
    const bcrypt = require('bcryptjs');
    const user = await User.findById(req.user.userId).select('+securityPassword');
    
    if (user.securityPassword) {
      if (!securityPassword) {
        return res.status(401).json({ 
          message: 'Se requiere contraseña de seguridad para aprobar devoluciones' 
        });
      }
      
      const isValidPassword = await bcrypt.compare(securityPassword, user.securityPassword);
      if (!isValidPassword) {
        return res.status(401).json({ 
          message: 'Contraseña de seguridad incorrecta' 
        });
      }
    }

    // Actualizar estado de la devolución
    returnDoc.status = 'APPROVED';
    returnDoc.approvalDate = new Date();
    returnDoc.approvedBy = req.user.userId;
    returnDoc.wasteType = wasteType || 'RESTORE';
    returnDoc.wasteReason = wasteReason;
    returnDoc.wastePhoto = wastePhoto;

    // Solo restaurar stock si NO es merma
    if (wasteType === 'RESTORE' || !wasteType) {
      for (const item of returnDoc.items) {
        await Product.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: item.quantity } }
        );
      }
      returnDoc.stockRestored = true;
    } else {
      // Es merma - no restaurar stock
      returnDoc.stockRestored = false;
    }

    // Actualizar estado de la venta
    const sale = await Sale.findById(returnDoc.saleId);
    if (sale) {
      sale.returnedAmount = (sale.returnedAmount || 0) + returnDoc.refundAmount;
      
      // Verificar si es devolución total o parcial
      if (returnDoc.returnType === 'TOTAL') {
        sale.status = 'RETURNED';
      } else {
        sale.status = 'PARTIALLY_RETURNED';
      }
      
      await sale.save();
    }

    await returnDoc.save();

    // Emitir evento de socket
    const populatedReturn = await Return.findById(returnDoc._id)
      .populate('saleId', 'ticketId totalAmount')
      .populate('approvedBy', 'name');
    socketEvents.emitReturnApproved(populatedReturn);

    const message = wasteType === 'WASTE' 
      ? 'Devolución aprobada y marcada como merma' 
      : 'Devolución aprobada y stock restaurado exitosamente';

    res.json({
      message,
      return: returnDoc
    });
  } catch (error) {
    console.error('Error al aprobar devolución:', error);
    res.status(500).json({ 
      message: 'Error al aprobar la devolución', 
      error: error.message 
    });
  }
};

// Rechazar devolución
exports.rejectReturn = async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason) {
      return res.status(400).json({ 
        message: 'Debe proporcionar un motivo de rechazo' 
      });
    }

    const returnDoc = await Return.findById(id);
    if (!returnDoc) {
      return res.status(404).json({ message: 'Devolución no encontrada' });
    }

    if (returnDoc.status !== 'PENDING') {
      return res.status(400).json({ 
        message: 'Solo se pueden rechazar devoluciones pendientes' 
      });
    }

    returnDoc.status = 'REJECTED';
    returnDoc.rejectionReason = rejectionReason;
    returnDoc.approvalDate = new Date();

    await returnDoc.save();

    // Emitir evento de socket
    const populatedReturn = await Return.findById(returnDoc._id)
      .populate('saleId', 'ticketId totalAmount');
    socketEvents.emitReturnRejected(populatedReturn);

    res.json({
      message: 'Devolución rechazada',
      return: returnDoc
    });
  } catch (error) {
    console.error('Error al rechazar devolución:', error);
    res.status(500).json({ 
      message: 'Error al rechazar la devolución', 
      error: error.message 
    });
  }
};

// Obtener todas las devoluciones con filtros
exports.getReturns = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    
    let query = {};

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const returns = await Return.find(query)
      .sort({ createdAt: -1 })
      .populate('saleId', 'ticketId date totalAmount')
      .populate('requestedBy', 'name')
      .populate('approvedBy', 'name');

    res.json(returns);
  } catch (error) {
    console.error('Error al obtener devoluciones:', error);
    res.status(500).json({ 
      message: 'Error al obtener devoluciones', 
      error: error.message 
    });
  }
};

// Obtener una devolución por ID
exports.getReturnById = async (req, res) => {
  try {
    const returnDoc = await Return.findById(req.params.id)
      .populate('saleId')
      .populate('requestedBy', 'name')
      .populate('approvedBy', 'name');
    
    if (!returnDoc) {
      return res.status(404).json({ message: 'Devolución no encontrada' });
    }

    res.json(returnDoc);
  } catch (error) {
    console.error('Error al obtener devolución:', error);
    res.status(500).json({ 
      message: 'Error al obtener la devolución', 
      error: error.message 
    });
  }
};

// Obtener devoluciones de una venta específica
exports.getReturnsBySale = async (req, res) => {
  try {
    const { saleId } = req.params;
    
    const returns = await Return.find({ saleId })
      .sort({ createdAt: -1 })
      .populate('requestedBy', 'name')
      .populate('approvedBy', 'name');

    res.json(returns);
  } catch (error) {
    console.error('Error al obtener devoluciones:', error);
    res.status(500).json({ 
      message: 'Error al obtener devoluciones', 
      error: error.message 
    });
  }
};

// Estadísticas de devoluciones
exports.getReturnsStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let matchStage = {};
    if (startDate || endDate) {
      matchStage.createdAt = {};
      if (startDate) matchStage.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        matchStage.createdAt.$lte = end;
      }
    }

    const stats = await Return.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalRefunded: { $sum: '$refundAmount' }
        }
      }
    ]);

    const totals = await Return.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalReturns: { $sum: 1 },
          totalRefunded: { $sum: '$refundAmount' }
        }
      }
    ]);

    res.json({
      byStatus: stats,
      totals: totals[0] || { totalReturns: 0, totalRefunded: 0 }
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ 
      message: 'Error al obtener estadísticas', 
      error: error.message 
    });
  }
};

const Expense = require('../models/Expense');
const CashRegister = require('../models/CashRegister');
const logger = require('../utils/logger');

// Crear un nuevo gasto
exports.createExpense = async (req, res) => {
  try {
    const { category, amount, description, date, cashRegisterId, receipt } = req.body;

    // Validaciones
    if (!category || !amount || !description) {
      return res.status(400).json({ 
        message: 'Categoría, monto y descripción son obligatorios' 
      });
    }

    if (amount <= 0) {
      return res.status(400).json({ 
        message: 'El monto debe ser mayor a 0' 
      });
    }

    // Si se proporciona cashRegisterId, verificar que existe y está abierta
    if (cashRegisterId) {
      const cashRegister = await CashRegister.findById(cashRegisterId);
      if (!cashRegister) {
        return res.status(404).json({ message: 'Caja no encontrada' });
      }
      if (cashRegister.status === 'closed') {
        return res.status(400).json({ 
          message: 'No se puede registrar un gasto en una caja cerrada' 
        });
      }
    }

    const expense = new Expense({
      category,
      amount,
      description,
      date: date || Date.now(),
      cashRegisterId,
      receipt,
      tenantId: req.user.tenantId
    });

    await expense.save();

    res.status(201).json(expense);
  } catch (error) {
    logger.error('Error al crear gasto', { error: error.message });
    res.status(500).json({ message: 'Error al crear el gasto', error: error.message });
  }
};

// Obtener todos los gastos con filtros
exports.getExpenses = async (req, res) => {
  try {
    const { startDate, endDate, category, cashRegisterId } = req.query;
    
    let query = {};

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

    // Filtro por categoría
    if (category) {
      query.category = category;
    }

    // Filtro por caja
    if (cashRegisterId) {
      query.cashRegisterId = cashRegisterId;
    }

    const expenses = await Expense.find(query)
      .sort({ date: -1 })
      .populate('cashRegisterId', 'openingDate closingDate');

    res.json(expenses);
  } catch (error) {
    console.error('Error al obtener gastos:', error);
    res.status(500).json({ message: 'Error al obtener gastos', error: error.message });
  }
};

// Obtener un gasto por ID
exports.getExpenseById = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id)
      .populate('cashRegisterId', 'openingDate closingDate');
    
    if (!expense) {
      return res.status(404).json({ message: 'Gasto no encontrado' });
    }

    res.json(expense);
  } catch (error) {
    console.error('Error al obtener gasto:', error);
    res.status(500).json({ message: 'Error al obtener el gasto', error: error.message });
  }
};

// Actualizar un gasto
exports.updateExpense = async (req, res) => {
  try {
    const { category, amount, description, date, receipt } = req.body;

    const expense = await Expense.findById(req.params.id);
    
    if (!expense) {
      return res.status(404).json({ message: 'Gasto no encontrado' });
    }

    // No permitir editar si está asociado a una caja cerrada
    if (expense.cashRegisterId) {
      const cashRegister = await CashRegister.findById(expense.cashRegisterId);
      if (cashRegister && cashRegister.status === 'closed') {
        return res.status(400).json({ 
          message: 'No se puede editar un gasto de una caja cerrada' 
        });
      }
    }

    if (category) expense.category = category;
    if (amount !== undefined) {
      if (amount <= 0) {
        return res.status(400).json({ message: 'El monto debe ser mayor a 0' });
      }
      expense.amount = amount;
    }
    if (description) expense.description = description;
    if (date) expense.date = date;
    if (receipt !== undefined) expense.receipt = receipt;

    await expense.save();

    res.json(expense);
  } catch (error) {
    console.error('Error al actualizar gasto:', error);
    res.status(500).json({ message: 'Error al actualizar el gasto', error: error.message });
  }
};

// Eliminar un gasto
exports.deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    
    if (!expense) {
      return res.status(404).json({ message: 'Gasto no encontrado' });
    }

    // No permitir eliminar si está asociado a una caja cerrada
    if (expense.cashRegisterId) {
      const cashRegister = await CashRegister.findById(expense.cashRegisterId);
      if (cashRegister && cashRegister.status === 'closed') {
        return res.status(400).json({ 
          message: 'No se puede eliminar un gasto de una caja cerrada' 
        });
      }
    }

    await Expense.findByIdAndDelete(req.params.id);

    res.json({ message: 'Gasto eliminado exitosamente' });
  } catch (error) {
    console.error('Error al eliminar gasto:', error);
    res.status(500).json({ message: 'Error al eliminar el gasto', error: error.message });
  }
};

// Obtener resumen de gastos por categoría
exports.getExpensesSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let matchStage = {};
    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate) matchStage.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        matchStage.date.$lte = end;
      }
    }

    const summary = await Expense.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);

    const totalExpenses = summary.reduce((sum, cat) => sum + cat.total, 0);

    res.json({
      summary,
      totalExpenses,
      totalCount: summary.reduce((sum, cat) => sum + cat.count, 0)
    });
  } catch (error) {
    console.error('Error al obtener resumen:', error);
    res.status(500).json({ message: 'Error al obtener resumen', error: error.message });
  }
};

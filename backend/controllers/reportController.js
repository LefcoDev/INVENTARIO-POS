const Sale = require('../models/Sale');
const Product = require('../models/Product');
const CashRegister = require('../models/CashRegister');

// @desc    Obtener datos del dashboard
// @route   GET /api/reports/dashboard
// @access  Private
const getDashboard = async (req, res) => {
  try {
    const { date } = req.query;

    // Establecer rango de fecha (hoy por defecto)
    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

    // Ventas del día - usar date field
    const todaySales = await Sale.find({
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: ['COMPLETED', 'PARTIALLY_RETURNED'] }
    });

    const todaySalesAmount = todaySales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const todaySalesCount = todaySales.length;

    // Productos con stock crítico
    const lowStockCount = await Product.countDocuments({
      $expr: { $lte: ['$stock', '$minStock'] },
      isActive: true
    });

    // Top productos más vendidos del día
    const topProducts = await Sale.aggregate([
      { 
        $match: { 
          date: { $gte: startOfDay, $lte: endOfDay },
          status: { $in: ['COMPLETED', 'PARTIALLY_RETURNED'] }
        } 
      },
      { $unwind: '$items' },
      { 
        $group: {
          _id: '$items.productId',
          name: { $first: '$items.name' },
          sku: { $first: '$items.sku' },
          totalSold: { $sum: '$items.qty' },
          revenue: { $sum: '$items.subtotal' }
        }
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 }
    ]);

    res.json({
      todaySales: {
        amount: todaySalesAmount,
        count: todaySalesCount
      },
      lowStockProducts: lowStockCount,
      topProducts
    });
  } catch (error) {
    console.error('Error al obtener dashboard:', error);
    res.status(500).json({ message: 'Error al obtener dashboard', error: error.message });
  }
};

// @desc    Obtener productos más vendidos
// @route   GET /api/reports/products/top-selling
// @access  Private
const getTopSellingProducts = async (req, res) => {
  try {
    const { startDate, endDate, limit = 10 } = req.query;

    const matchQuery = {};

    if (startDate || endDate) {
      matchQuery.date = {};
      if (startDate) {
        matchQuery.date.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        matchQuery.date.$lte = end;
      }
    }

    const topProducts = await Sale.aggregate([
      { $match: matchQuery },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          productName: { $first: '$items.name' },
          sku: { $first: '$items.sku' },
          totalSold: { $sum: '$items.qty' },
          revenue: { $sum: '$items.subtotal' }
        }
      },
      { $sort: { totalSold: -1 } },
      { $limit: parseInt(limit) }
    ]);

    res.json({ products: topProducts });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener productos más vendidos', error: error.message });
  }
};

// @desc    Obtener ventas por método de pago
// @route   GET /api/reports/sales/by-method
// @access  Private
const getSalesByPaymentMethod = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const matchQuery = {};

    if (startDate || endDate) {
      matchQuery.date = {};
      if (startDate) {
        matchQuery.date.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        matchQuery.date.$lte = end;
      }
    }

    const salesByMethod = await Sale.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          total: { $sum: '$totalAmount' }
        }
      },
      { $sort: { total: -1 } }
    ]);

    // Convertir a objeto para facilitar acceso
    const byMethod = {};
    salesByMethod.forEach(item => {
      byMethod[item._id] = {
        count: item.count,
        total: item.total
      };
    });

    res.json({ byMethod });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener ventas por método', error: error.message });
  }
};

// @desc    Obtener ventas de los últimos 7 días
// @route   GET /api/reports/sales/weekly
// @access  Private
const getWeeklySales = async (req, res) => {
  try {
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const salesByDay = await Sale.aggregate([
      {
        $match: {
          date: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$date' }
          },
          count: { $sum: 1 },
          total: { $sum: '$totalAmount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Crear array con todos los días (incluso si no hay ventas)
    const daysData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayData = salesByDay.find(s => s._id === dateStr);
      
      daysData.push({
        date: dateStr,
        day: date.toLocaleDateString('es-CL', { weekday: 'short' }),
        count: dayData ? dayData.count : 0,
        total: dayData ? dayData.total : 0
      });
    }

    res.json({ days: daysData });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener ventas semanales', error: error.message });
  }
};

// @desc    Obtener estado de caja actual
// @route   GET /api/reports/cash-status
// @access  Private
const getCashStatus = async (req, res) => {
  try {
    const openCash = await CashRegister.findOne({ status: 'ABIERTA' })
      .populate('cashierId', 'name fullName')
      .sort({ openingDate: -1 });

    if (!openCash) {
      return res.json({ isOpen: false, cash: null });
    }

    // Calcular total de ventas desde apertura
    // Primero intentar buscar por cashRegisterId, si no existe buscar por fecha
    let sales = await Sale.find({
      cashRegisterId: openCash._id,
      status: 'COMPLETED'
    });

    // Si no hay ventas con cashRegisterId, buscar por fecha (compatibilidad con ventas antiguas)
    if (sales.length === 0) {
      sales = await Sale.find({
        createdAt: { $gte: openCash.openingDate },
        status: 'COMPLETED'
      });
    }

    const salesTotal = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const expectedCash = openCash.openingAmount + salesTotal;

    const response = {
      isOpen: true,
      cash: {
        ...openCash.toObject(),
        openedBy: openCash.cashierId, // Mapear cashierId a openedBy para compatibilidad
        openedAt: openCash.openingDate, // Mapear openingDate a openedAt
        initialAmount: openCash.openingAmount, // Mapear para consistencia
        salesTotal,
        expectedCash,
        salesCount: sales.length
      }
    };

    console.log('💰 Cash status response:', {
      isOpen: response.isOpen,
      cashierName: openCash.cashierId?.name,
      cashierFullName: openCash.cashierId?.fullName,
      openingAmount: openCash.openingAmount,
      salesCount: sales.length,
      salesTotal
    });

    res.json(response);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener estado de caja', error: error.message });
  }
};

// @desc    Obtener productos con menor rotación
// @route   GET /api/reports/products/low-rotation
// @access  Private
const getLowRotationProducts = async (req, res) => {
  try {
    const { startDate, endDate, limit = 10 } = req.query;

    // Rango de fechas (últimos 30 días por defecto)
    const end = endDate ? new Date(endDate) : new Date();
    const start = startDate ? new Date(startDate) : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Obtener productos vendidos en el período
    const productSales = await Sale.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          totalSold: { $sum: '$items.qty' },
          revenue: { $sum: '$items.subtotal' }
        }
      }
    ]);

    // Crear mapa de ventas por producto
    const salesMap = {};
    productSales.forEach(item => {
      salesMap[item._id.toString()] = item.totalSold;
    });

    // Obtener todos los productos activos
    const allProducts = await Product.find({ isActive: true })
      .select('name sku stock price cost category')
      .lean();

    // Agregar cantidad vendida (0 si no se vendió)
    const productsWithSales = allProducts.map(product => ({
      ...product,
      totalSold: salesMap[product._id.toString()] || 0,
      daysInStock: Math.ceil((end - new Date(product.createdAt)) / (1000 * 60 * 60 * 24))
    }));

    // Ordenar por menor rotación (menos vendidos primero)
    const lowRotation = productsWithSales
      .sort((a, b) => a.totalSold - b.totalSold)
      .slice(0, parseInt(limit));

    res.json({ products: lowRotation });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener productos con baja rotación', error: error.message });
  }
};

// @desc    Obtener análisis de márgenes de ganancia por producto
// @route   GET /api/reports/products/profit-margin
// @access  Private
const getProfitMargins = async (req, res) => {
  try {
    const { startDate, endDate, limit = 20, sortBy = 'margin' } = req.query;

    // Rango de fechas (últimos 30 días por defecto)
    const end = endDate ? new Date(endDate) : new Date();
    const start = startDate ? new Date(startDate) : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Obtener ventas por producto
    const productSales = await Sale.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          name: { $first: '$items.name' },
          totalSold: { $sum: '$items.qty' },
          revenue: { $sum: '$items.subtotal' }
        }
      }
    ]);

    // Obtener información de costos de productos
    const productIds = productSales.map(p => p._id);
    const products = await Product.find({ _id: { $in: productIds } })
      .select('_id name sku price cost category')
      .lean();

    // Crear mapa de productos
    const productMap = {};
    products.forEach(p => {
      productMap[p._id.toString()] = p;
    });

    // Calcular márgenes
    const margins = productSales.map(sale => {
      const product = productMap[sale._id.toString()];
      if (!product) return null;

      const totalCost = product.cost * sale.totalSold;
      const profit = sale.revenue - totalCost;
      const marginPercent = sale.revenue > 0 ? (profit / sale.revenue) * 100 : 0;

      return {
        productId: sale._id,
        name: product.name,
        sku: product.sku,
        category: product.category,
        price: product.price,
        cost: product.cost,
        unitMargin: product.price - product.cost,
        unitMarginPercent: product.price > 0 ? ((product.price - product.cost) / product.price) * 100 : 0,
        totalSold: sale.totalSold,
        revenue: sale.revenue,
        totalCost: totalCost,
        totalProfit: profit,
        profitMarginPercent: marginPercent
      };
    }).filter(Boolean);

    // Ordenar según criterio
    let sorted;
    switch (sortBy) {
      case 'profit':
        sorted = margins.sort((a, b) => b.totalProfit - a.totalProfit);
        break;
      case 'margin':
        sorted = margins.sort((a, b) => b.profitMarginPercent - a.profitMarginPercent);
        break;
      case 'revenue':
        sorted = margins.sort((a, b) => b.revenue - a.revenue);
        break;
      default:
        sorted = margins.sort((a, b) => b.totalProfit - a.totalProfit);
    }

    // Calcular totales
    const totals = {
      totalRevenue: margins.reduce((sum, m) => sum + m.revenue, 0),
      totalCost: margins.reduce((sum, m) => sum + m.totalCost, 0),
      totalProfit: margins.reduce((sum, m) => sum + m.totalProfit, 0)
    };
    totals.averageMargin = totals.totalRevenue > 0 
      ? (totals.totalProfit / totals.totalRevenue) * 100 
      : 0;

    res.json({
      products: sorted.slice(0, parseInt(limit)),
      totals,
      period: { start, end }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al calcular márgenes de ganancia', error: error.message });
  }
};

module.exports = {
  getDashboard,
  getTopSellingProducts,
  getSalesByPaymentMethod,
  getWeeklySales,
  getCashStatus,
  getLowRotationProducts,
  getProfitMargins
};

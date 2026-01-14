const logger = require('./logger');

class SocketEvents {
  constructor() {
    this.io = null;
  }

  initialize(io) {
    this.io = io;
    logger.info('Socket events inicializados');
  }

  // Eventos de productos
  emitProductCreated(product) {
    if (!this.io) return;
    this.io.to('all').emit('product:created', {
      product,
      timestamp: new Date()
    });
    logger.info('Evento product:created emitido', { productId: product._id });
  }

  emitProductUpdated(product) {
    if (!this.io) return;
    this.io.to('all').emit('product:updated', {
      product,
      timestamp: new Date()
    });
    logger.info('Evento product:updated emitido', { productId: product._id });
  }

  emitProductDeleted(productId) {
    if (!this.io) return;
    this.io.to('all').emit('product:deleted', {
      productId,
      timestamp: new Date()
    });
    logger.info('Evento product:deleted emitido', { productId });
  }

  emitStockUpdated(product, movement) {
    if (!this.io) return;
    this.io.to('all').emit('stock:updated', {
      product,
      movement,
      timestamp: new Date()
    });
    
    // Alertar a admins si stock bajo
    if (product.stock <= product.minStock) {
      this.io.to('role:admin').emit('stock:low', {
        product,
        timestamp: new Date()
      });
    }
    
    logger.info('Evento stock:updated emitido', { 
      productId: product._id, 
      stock: product.stock 
    });
  }

  // Eventos de ventas
  emitSaleCreated(sale) {
    if (!this.io) return;
    this.io.to('all').emit('sale:created', {
      sale,
      timestamp: new Date()
    });
    
    // Notificar a admins
    this.io.to('role:admin').emit('sale:notification', {
      saleId: sale._id,
      total: sale.total,
      items: sale.items.length,
      cashier: sale.cashier,
      timestamp: new Date()
    });
    
    logger.info('Evento sale:created emitido', { saleId: sale._id });
  }

  emitSaleCancelled(sale) {
    if (!this.io) return;
    this.io.to('all').emit('sale:cancelled', {
      sale,
      timestamp: new Date()
    });
    
    // Notificar a admins
    this.io.to('role:admin').emit('sale:cancellation-notification', {
      saleId: sale._id,
      ticketId: sale.ticketId,
      total: sale.total,
      reason: sale.cancellationReason,
      timestamp: new Date()
    });
    
    logger.info('Evento sale:cancelled emitido', { saleId: sale._id });
  }

  // Eventos de caja
  emitCashRegisterOpened(cashRegister) {
    if (!this.io) return;
    this.io.to('role:admin').emit('cash-register:opened', {
      cashRegister,
      timestamp: new Date()
    });
    logger.info('Evento cash-register:opened emitido', { 
      cashRegisterId: cashRegister._id 
    });
  }

  emitCashRegisterClosed(cashRegister) {
    if (!this.io) return;
    this.io.to('role:admin').emit('cash-register:closed', {
      cashRegister,
      timestamp: new Date()
    });
    logger.info('Evento cash-register:closed emitido', { 
      cashRegisterId: cashRegister._id 
    });
  }

  // Eventos de categorías
  emitCategoryCreated(category) {
    if (!this.io) return;
    this.io.to('all').emit('category:created', {
      category,
      timestamp: new Date()
    });
  }

  emitCategoryUpdated(category) {
    if (!this.io) return;
    this.io.to('all').emit('category:updated', {
      category,
      timestamp: new Date()
    });
  }

  emitCategoryDeleted(categoryId) {
    if (!this.io) return;
    this.io.to('all').emit('category:deleted', {
      categoryId,
      timestamp: new Date()
    });
  }

  // Notificaciones generales
  emitNotification(userId, notification) {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit('notification', {
      ...notification,
      timestamp: new Date()
    });
  }

  emitBroadcastNotification(notification) {
    if (!this.io) return;
    this.io.to('all').emit('notification:broadcast', {
      ...notification,
      timestamp: new Date()
    });
  }

  // Evento personalizado para admin
  emitAdminAlert(alert) {
    if (!this.io) return;
    this.io.to('role:admin').emit('admin:alert', {
      ...alert,
      timestamp: new Date()
    });
  }

  // Eventos de devoluciones
  emitReturnCreated(returnDoc) {
    if (!this.io) return;
    this.io.to('role:admin').emit('return:created', {
      return: returnDoc,
      timestamp: new Date()
    });
    logger.info('Evento return:created emitido', { returnId: returnDoc._id });
  }

  emitReturnApproved(returnDoc) {
    if (!this.io) return;
    this.io.to('all').emit('return:approved', {
      return: returnDoc,
      timestamp: new Date()
    });
    logger.info('Evento return:approved emitido', { returnId: returnDoc._id });
  }

  emitReturnRejected(returnDoc) {
    if (!this.io) return;
    this.io.to('all').emit('return:rejected', {
      return: returnDoc,
      timestamp: new Date()
    });
    logger.info('Evento return:rejected emitido', { returnId: returnDoc._id });
  }

  // Eventos de órdenes de compra
  emitPurchaseOrderCreated(purchaseOrder) {
    if (!this.io) return;
    this.io.to('role:admin').emit('purchase-order:created', {
      purchaseOrder,
      timestamp: new Date()
    });
    logger.info('Evento purchase-order:created emitido', { 
      purchaseOrderId: purchaseOrder._id 
    });
  }

  emitPurchaseOrderReceived(purchaseOrder) {
    if (!this.io) return;
    this.io.to('all').emit('purchase-order:received', {
      purchaseOrder,
      timestamp: new Date()
    });
    logger.info('Evento purchase-order:received emitido', { 
      purchaseOrderId: purchaseOrder._id 
    });
  }

  emitPurchaseOrderCancelled(purchaseOrder) {
    if (!this.io) return;
    this.io.to('role:admin').emit('purchase-order:cancelled', {
      purchaseOrder,
      timestamp: new Date()
    });
    logger.info('Evento purchase-order:cancelled emitido', { 
      purchaseOrderId: purchaseOrder._id 
    });
  }
}

module.exports = new SocketEvents();

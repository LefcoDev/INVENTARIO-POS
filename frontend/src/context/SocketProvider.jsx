import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket debe usarse dentro de un SocketProvider');
  }
  return context;
};

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    // Crear conexión socket
    const socketInstance = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      console.log('✅ Socket conectado:', socketInstance.id);
      setConnected(true);
      toast.success('Conectado a tiempo real', { duration: 2000 });
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('❌ Socket desconectado:', reason);
      setConnected(false);
      if (reason === 'io server disconnect') {
        // El servidor cerró la conexión, reconectar manualmente
        socketInstance.connect();
      }
    });

    socketInstance.on('connect_error', (error) => {
      console.error('❌ Error de conexión socket:', error.message);
      setConnected(false);
    });

    // Eventos de productos
    socketInstance.on('product:created', (data) => {
      console.log('📦 Producto creado:', data.product?.name);
      toast.success(`Producto creado: ${data.product?.name}`);
      setEvents(prev => [...prev, { type: 'product:created', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('product:created', { detail: data }));
    });

    socketInstance.on('product:updated', (data) => {
      console.log('📝 Producto actualizado:', data.product?.name);
      toast.success(`Producto actualizado: ${data.product?.name}`);
      setEvents(prev => [...prev, { type: 'product:updated', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('product:updated', { detail: data }));
    });

    socketInstance.on('product:deleted', (data) => {
      console.log('🗑️ Producto eliminado:', data.productId);
      toast.error('Producto eliminado');
      setEvents(prev => [...prev, { type: 'product:deleted', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('product:deleted', { detail: data }));
    });

    socketInstance.on('stock:updated', (data) => {
      console.log('📊 Stock actualizado:', data.product?.name, 'nuevo stock:', data.product?.stock);
      setEvents(prev => [...prev, { type: 'stock:updated', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('stock:updated', { detail: data }));
    });

    socketInstance.on('stock:low', (data) => {
      console.log('⚠️ Stock bajo:', data.product?.name);
      toast.error(`⚠️ Stock bajo: ${data.product?.name} (${data.product?.stock} unidades)`);
      setEvents(prev => [...prev, { type: 'stock:low', data, timestamp: new Date() }]);
    });

    // Eventos de ventas
    socketInstance.on('sale:created', (data) => {
      console.log('💰 Venta creada:', data.sale?.ticketId);
      toast.success(`Venta registrada: ${data.sale?.ticketId}`);
      setEvents(prev => [...prev, { type: 'sale:created', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('sale:created', { detail: data }));
    });

    socketInstance.on('sale:notification', (data) => {
      console.log('🔔 Notificación de venta para admin:', data);
      // Solo mostrar para admins
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.role === 'admin') {
        toast.success(`💰 Nueva venta: $${data.total?.toLocaleString()} - ${data.items} productos`);
      }
      setEvents(prev => [...prev, { type: 'sale:notification', data, timestamp: new Date() }]);
    });

    socketInstance.on('sale:cancelled', (data) => {
      console.log('❌ Venta cancelada:', data.sale?.ticketId);
      toast.error(`Venta cancelada: ${data.sale?.ticketId}`);
      setEvents(prev => [...prev, { type: 'sale:cancelled', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('sale:cancelled', { detail: data }));
    });

    socketInstance.on('sale:cancellation-notification', (data) => {
      console.log('🔔 Notificación de cancelación para admin:', data);
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.role === 'admin') {
        toast.error(`❌ Venta cancelada: ${data.ticketId} - ${data.reason}`, { duration: 5000 });
      }
      setEvents(prev => [...prev, { type: 'sale:cancellation-notification', data, timestamp: new Date() }]);
    });

    // Eventos de caja
    socketInstance.on('cash-register:opened', (data) => {
      console.log('🏦 Caja abierta', data);
      toast.success('Caja abierta');
      setEvents(prev => [...prev, { type: 'cash-register:opened', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('cash-register:opened', { detail: data }));
    });

    socketInstance.on('cash-register:closed', (data) => {
      console.log('🏦 Caja cerrada', data);
      toast.success('Caja cerrada');
      setEvents(prev => [...prev, { type: 'cash-register:closed', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('cash-register:closed', { detail: data }));
    });

    // Eventos de categorías
    socketInstance.on('category:created', (data) => {
      console.log('🏷️ Categoría creada:', data.category?.name);
      setEvents(prev => [...prev, { type: 'category:created', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('category:created', { detail: data }));
    });

    socketInstance.on('category:updated', (data) => {
      console.log('🏷️ Categoría actualizada:', data.category?.name);
      setEvents(prev => [...prev, { type: 'category:updated', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('category:updated', { detail: data }));
    });

    socketInstance.on('category:deleted', (data) => {
      console.log('🏷️ Categoría eliminada');
      setEvents(prev => [...prev, { type: 'category:deleted', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('category:deleted', { detail: data }));
    });

    // Eventos de órdenes de compra
    socketInstance.on('purchase-order:created', (data) => {
      console.log('📋 Orden de compra creada');
      toast.success('Nueva orden de compra creada');
      setEvents(prev => [...prev, { type: 'purchase-order:created', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('purchase-order:created', { detail: data }));
    });

    socketInstance.on('purchase-order:received', (data) => {
      console.log('📦 Orden de compra recibida');
      toast.success('Orden de compra recibida');
      setEvents(prev => [...prev, { type: 'purchase-order:received', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('purchase-order:received', { detail: data }));
    });

    socketInstance.on('purchase-order:cancelled', (data) => {
      console.log('❌ Orden de compra cancelada');
      toast.error('Orden de compra cancelada');
      setEvents(prev => [...prev, { type: 'purchase-order:cancelled', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('purchase-order:cancelled', { detail: data }));
    });

    // Eventos de devoluciones
    socketInstance.on('return:created', (data) => {
      console.log('🔄 Devolución solicitada:', data);
      toast.error(`⚠️ Nueva solicitud de devolución - ${data.return?.saleId?.ticketId || 'Venta'}`, { duration: 5000 });
      setEvents(prev => [...prev, { type: 'return:created', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('return:created', { detail: data }));
    });

    socketInstance.on('return:approved', (data) => {
      console.log('✅ Devolución aprobada:', data);
      toast.success(`Devolución aprobada - ${data.return?.saleId?.ticketId || 'Venta'}`);
      setEvents(prev => [...prev, { type: 'return:approved', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('return:approved', { detail: data }));
    });

    socketInstance.on('return:rejected', (data) => {
      console.log('❌ Devolución rechazada:', data);
      toast.error(`Devolución rechazada - ${data.return?.saleId?.ticketId || 'Venta'}`);
      setEvents(prev => [...prev, { type: 'return:rejected', data, timestamp: new Date() }]);
      window.dispatchEvent(new CustomEvent('return:rejected', { detail: data }));
    });

    // Notificaciones generales
    socketInstance.on('notification', (data) => {
      console.log('🔔 Notificación:', data);
      toast(data.message || 'Nueva notificación', { icon: '🔔' });
      setEvents(prev => [...prev, { type: 'notification', data, timestamp: new Date() }]);
    });

    socketInstance.on('notification:broadcast', (data) => {
      console.log('📢 Notificación broadcast:', data);
      toast(data.message || 'Anuncio del sistema', { icon: '📢', duration: 5000 });
      setEvents(prev => [...prev, { type: 'notification:broadcast', data, timestamp: new Date() }]);
    });

    // Alertas para admin
    socketInstance.on('admin:alert', (data) => {
      console.log('⚠️ Alerta admin:', data);
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.role === 'admin') {
        toast.error(data.message || 'Alerta del sistema', { duration: 5000 });
      }
      setEvents(prev => [...prev, { type: 'admin:alert', data, timestamp: new Date() }]);
    });

    // Eventos de usuarios conectados (solo para admin)
    socketInstance.on('user:connected', (data) => {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.role === 'admin') {
        console.log('👤 Usuario conectado:', data.userName);
        toast.success(`👤 ${data.userName} se conectó`, { duration: 3000 });
      }
      setEvents(prev => [...prev, { type: 'user:connected', data, timestamp: new Date() }]);
    });

    socketInstance.on('user:disconnected', (data) => {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.role === 'admin') {
        console.log('👤 Usuario desconectado:', data.userName);
        toast(`👤 ${data.userName} se desconectó`, { duration: 3000 });
      }
      setEvents(prev => [...prev, { type: 'user:disconnected', data, timestamp: new Date() }]);
    });

    setSocket(socketInstance);

    return () => {
      console.log('Cerrando conexión socket...');
      socketInstance.disconnect();
    };
  }, []);

  const clearEvents = useCallback(() => {
    setEvents([]);
  }, []);

  const value = {
    socket,
    connected,
    events,
    clearEvents
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

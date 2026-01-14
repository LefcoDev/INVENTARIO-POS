import { useEffect, useState } from 'react';
import { useSocket } from '../../context/SocketProvider';
import { Activity, ShoppingCart, Package, Wallet, AlertCircle, Users, TrendingUp, RefreshCcw } from 'lucide-react';
import { formatCLP, formatDateTime } from '../../utils/formatters';

export default function RealTimeActivity() {
  const { socket, isConnected } = useSocket();
  const [activities, setActivities] = useState([]);
  const [connectedUsers, setConnectedUsers] = useState([]);
  const [stats, setStats] = useState({
    salesCount: 0,
    salesAmount: 0,
    stockUpdates: 0
  });

  useEffect(() => {
    if (!socket) return;

    // Escuchar eventos de ventas
    const handleSaleCreated = (event) => {
      const data = event.detail || event.data || {};
      console.log('🔥 RealTimeActivity recibió sale:created:', data);
      
      const sale = data.sale || {};
      const activity = {
        id: Date.now() + Math.random(),
        type: 'sale',
        icon: ShoppingCart,
        color: 'text-green-600 bg-green-50',
        title: 'Nueva venta registrada',
        description: `${sale.items?.length || 0} productos - ${formatCLP(sale.total || 0)}`,
        user: sale.cashier?.name || 'Desconocido',
        timestamp: new Date(data.timestamp || Date.now())
      };
      
      setActivities(prev => [activity, ...prev].slice(0, 50));
      setStats(prev => ({
        ...prev,
        salesCount: prev.salesCount + 1,
        salesAmount: prev.salesAmount + (sale.total || 0)
      }));
    };

    // Escuchar eventos de productos
    const handleProductCreated = (event) => {
      const data = event.detail || event.data || {};
      const product = data.product || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'product',
        icon: Package,
        color: 'text-blue-600 bg-blue-50',
        title: 'Producto creado',
        description: product.name || 'Producto sin nombre',
        user: 'Sistema',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
    };

    const handleProductUpdated = (event) => {
      const data = event.detail || event.data || {};
      const product = data.product || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'product',
        icon: Package,
        color: 'text-blue-600 bg-blue-50',
        title: 'Producto actualizado',
        description: product.name || 'Producto sin nombre',
        user: 'Sistema',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
    };

    const handleStockUpdated = (event) => {
      const data = event.detail || event.data || {};
      const product = data.product || {};
      const movement = data.movement || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'stock',
        icon: TrendingUp,
        color: 'text-purple-600 bg-purple-50',
        title: 'Stock actualizado',
        description: `${product.name}: ${product.stock} unidades`,
        user: movement.user?.name || 'Sistema',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
      setStats(prev => ({
        ...prev,
        stockUpdates: prev.stockUpdates + 1
      }));
    };

    const handleStockLow = (event) => {
      const data = event.detail || event.data || {};
      const product = data.product || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'alert',
        icon: AlertCircle,
        color: 'text-red-600 bg-red-50',
        title: '⚠️ Stock crítico',
        description: `${product.name}: ${product.stock} unidades (mínimo: ${product.minStock})`,
        user: 'Sistema',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
    };

    // Escuchar eventos de caja
    const handleCashRegisterOpened = (event) => {
      const data = event.detail || event.data || {};
      const cashRegister = data.cashRegister || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'cash',
        icon: Wallet,
        color: 'text-orange-600 bg-orange-50',
        title: '🔓 Caja abierta',
        description: `Monto inicial: ${formatCLP(cashRegister.openingAmount || 0)}`,
        user: cashRegister.cashierId?.name || 'Desconocido',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
    };

    const handleCashRegisterClosed = (event) => {
      const data = event.detail || event.data || {};
      const cashRegister = data.cashRegister || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'cash',
        icon: Wallet,
        color: 'text-gray-600 bg-gray-50',
        title: '🔒 Caja cerrada',
        description: `Total: ${formatCLP(cashRegister.closingAmount || 0)} | Diferencia: ${formatCLP(cashRegister.difference || 0)}`,
        user: cashRegister.cashierId?.name || 'Desconocido',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
    };

    // Escuchar eventos de usuarios
    const handleUserConnected = (event) => {
      const data = event.detail || event.data || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'user',
        icon: Users,
        color: 'text-green-600 bg-green-50',
        title: '✅ Usuario conectado',
        description: data.email || data.userName || 'Usuario',
        user: data.name || data.userName || 'Usuario',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
      
      setConnectedUsers(prev => {
        const userId = data.userId || data.id;
        const exists = prev.find(u => u.id === userId);
        if (!exists && userId) {
          return [...prev, { id: userId, ...data, connectedAt: new Date() }];
        }
        return prev;
      });
    };

    const handleUserDisconnected = (event) => {
      const data = event.detail || event.data || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'user',
        icon: Users,
        color: 'text-gray-600 bg-gray-50',
        title: '❌ Usuario desconectado',
        description: data.email || data.userName || 'Usuario',
        user: data.name || data.userName || 'Usuario',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
      
      const userId = data.userId || data.id;
      setConnectedUsers(prev => prev.filter(u => u.id !== userId));
    };

    // Escuchar eventos de devoluciones
    const handleReturnCreated = (event) => {
      const data = event.detail || event.data || {};
      const returnDoc = data.return || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'return',
        icon: RefreshCcw,
        color: 'text-yellow-600 bg-yellow-50',
        title: '⚠️ Solicitud de devolución',
        description: `Venta ${returnDoc.saleId?.ticketId || 'N/A'} - ${formatCLP(returnDoc.refundAmount || 0)}`,
        user: returnDoc.requestedBy?.name || 'Cliente',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
    };

    const handleReturnApproved = (event) => {
      const data = event.detail || event.data || {};
      const returnDoc = data.return || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'return',
        icon: RefreshCcw,
        color: 'text-green-600 bg-green-50',
        title: '✅ Devolución aprobada',
        description: `Venta ${returnDoc.saleId?.ticketId || 'N/A'} - ${formatCLP(returnDoc.refundAmount || 0)}`,
        user: returnDoc.approvedBy?.name || 'Admin',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
    };

    const handleReturnRejected = (event) => {
      const data = event.detail || event.data || {};
      const returnDoc = data.return || {};
      
      const activity = {
        id: Date.now() + Math.random(),
        type: 'return',
        icon: RefreshCcw,
        color: 'text-red-600 bg-red-50',
        title: '❌ Devolución rechazada',
        description: `Venta ${returnDoc.saleId?.ticketId || 'N/A'} - Motivo: ${returnDoc.rejectionReason || 'No especificado'}`,
        user: 'Admin',
        timestamp: new Date(data.timestamp || Date.now())
      };
      setActivities(prev => [activity, ...prev].slice(0, 50));
    };

    // Registrar listeners
    window.addEventListener('sale:created', handleSaleCreated);
    window.addEventListener('product:created', handleProductCreated);
    window.addEventListener('product:updated', handleProductUpdated);
    window.addEventListener('stock:updated', handleStockUpdated);
    window.addEventListener('stock:low', handleStockLow);
    window.addEventListener('cash-register:opened', handleCashRegisterOpened);
    window.addEventListener('cash-register:closed', handleCashRegisterClosed);
    window.addEventListener('user:connected', handleUserConnected);
    window.addEventListener('user:disconnected', handleUserDisconnected);
    window.addEventListener('return:created', handleReturnCreated);
    window.addEventListener('return:approved', handleReturnApproved);
    window.addEventListener('return:rejected', handleReturnRejected);

    return () => {
      window.removeEventListener('sale:created', handleSaleCreated);
      window.removeEventListener('product:created', handleProductCreated);
      window.removeEventListener('product:updated', handleProductUpdated);
      window.removeEventListener('stock:updated', handleStockUpdated);
      window.removeEventListener('stock:low', handleStockLow);
      window.removeEventListener('cash-register:opened', handleCashRegisterOpened);
      window.removeEventListener('cash-register:closed', handleCashRegisterClosed);
      window.removeEventListener('user:connected', handleUserConnected);
      window.removeEventListener('user:disconnected', handleUserDisconnected);
      window.removeEventListener('return:created', handleReturnCreated);
      window.removeEventListener('return:approved', handleReturnApproved);
      window.removeEventListener('return:rejected', handleReturnRejected);
    };
  }, [socket]);

  const getRelativeTime = (date) => {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    if (seconds < 60) return 'Hace un momento';
    if (seconds < 3600) return `Hace ${Math.floor(seconds / 60)} min`;
    if (seconds < 86400) return `Hace ${Math.floor(seconds / 3600)} h`;
    return date.toLocaleDateString('es-CL');
  };

  return (
    <div className="space-y-6">
      {/* Estado de conexión y estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Estado de Socket */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
            <div>
              <p className="text-sm text-slate-500">Socket</p>
              <p className="font-semibold text-slate-900">
                {isConnected ? 'Conectado' : 'Desconectado'}
              </p>
            </div>
          </div>
        </div>

        {/* Usuarios conectados */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <Users className="text-blue-600" size={24} />
            <div>
              <p className="text-sm text-slate-500">Usuarios</p>
              <p className="font-semibold text-slate-900">{connectedUsers.length}</p>
            </div>
          </div>
        </div>

        {/* Ventas de la sesión */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <ShoppingCart className="text-green-600" size={24} />
            <div>
              <p className="text-sm text-slate-500">Ventas</p>
              <p className="font-semibold text-slate-900">{stats.salesCount}</p>
              <p className="text-xs text-slate-500">{formatCLP(stats.salesAmount)}</p>
            </div>
          </div>
        </div>

        {/* Actualizaciones de stock */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-purple-600" size={24} />
            <div>
              <p className="text-sm text-slate-500">Movimientos</p>
              <p className="font-semibold text-slate-900">{stats.stockUpdates}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Feed de actividad */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-slate-200">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Activity size={20} className="text-primary" />
              Actividad en Tiempo Real
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Últimos {activities.length} eventos
            </p>
          </div>
          
          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {activities.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <Activity size={48} className="mx-auto mb-3 opacity-50" />
                <p>No hay actividad reciente</p>
                <p className="text-sm mt-1">Los eventos aparecerán aquí en tiempo real</p>
              </div>
            ) : (
              activities.map((activity) => (
                <div key={activity.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${activity.color}`}>
                      <activity.icon size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900">{activity.title}</p>
                      <p className="text-sm text-slate-600 mt-1 truncate">{activity.description}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                        <span>{activity.user}</span>
                        <span>•</span>
                        <span>{getRelativeTime(activity.timestamp)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Panel de usuarios conectados */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Users size={20} className="text-primary" />
              Usuarios Conectados
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {connectedUsers.length} en línea
            </p>
          </div>
          
          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {connectedUsers.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <Users size={48} className="mx-auto mb-3 opacity-50" />
                <p>Sin usuarios conectados</p>
              </div>
            ) : (
              connectedUsers.map((user) => (
                <div key={user.id} className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                        {user.name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 truncate">{user.name}</p>
                      <p className="text-sm text-slate-500 truncate">{user.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          user.role === 'ADMIN' 
                            ? 'bg-purple-100 text-purple-700' 
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {user.role}
                        </span>
                        <span className="text-xs text-slate-400">
                          {getRelativeTime(user.connectedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

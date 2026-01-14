import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import { Package, ShoppingCart, AlertCircle, TrendingUp, DollarSign, Calendar, Wallet, Bell } from 'lucide-react';
import { formatCLP } from '../utils/formatters';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from '../api/axios';
import toast from 'react-hot-toast';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import RealTimeActivity from '../components/admin/RealTimeActivity';
import useAuthStore from '../store/authStore';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [dashboard, setDashboard] = useState({
    todaySales: { amount: 0, count: 0 },
    lowStockProducts: 0,
    topProducts: []
  });
  const [weeklySales, setWeeklySales] = useState([]);
  const [cashStatus, setCashStatus] = useState({ isOpen: false, cash: null });
  const [lowStockList, setLowStockList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Superadmin no carga datos del dashboard
    if (user?.role === 'superadmin') {
      setLoading(false);
      return;
    }
    fetchDashboardData();
  }, []);

  // Escuchar eventos en tiempo real
  useEffect(() => {
    const handleSaleCreated = (event) => {
      const data = event.detail || event.data || {};
      console.log('🔄 Dashboard: Venta creada, actualizando datos...', data);
      
      // Actualizar ventas del día
      setDashboard(prev => ({
        ...prev,
        todaySales: {
          amount: prev.todaySales.amount + (data.sale?.totalAmount || 0),
          count: prev.todaySales.count + 1
        }
      }));

      // Actualizar estado de caja si está abierta
      if (cashStatus.isOpen) {
        setCashStatus(prev => ({
          ...prev,
          cash: {
            ...prev.cash,
            salesTotal: (prev.cash?.salesTotal || 0) + (data.sale?.totalAmount || 0),
            expectedCash: (prev.cash?.expectedCash || 0) + (data.sale?.totalAmount || 0),
            salesCount: (prev.cash?.salesCount || 0) + 1
          }
        }));
      }

      // Recargar top productos
      fetchTopProducts();
    };

    const handleStockUpdated = (event) => {
      console.log('🔄 Dashboard: Stock actualizado, recargando...');
      // Recargar productos con stock bajo
      fetchLowStockProducts();
    };

    const handleCashOpened = (event) => {
      const data = event.detail || event.data || {};
      console.log('🏦 Dashboard: Caja abierta', data);
      toast.success('Caja abierta por ' + (data.cashRegister?.openedBy?.fullName || 'un cajero'));
      fetchCashStatus();
    };

    const handleCashClosed = (event) => {
      console.log('🏦 Dashboard: Caja cerrada');
      toast.info('Caja cerrada');
      fetchCashStatus();
    };

    window.addEventListener('sale:created', handleSaleCreated);
    window.addEventListener('stock:updated', handleStockUpdated);
    window.addEventListener('cash-register:opened', handleCashOpened);
    window.addEventListener('cash-register:closed', handleCashClosed);

    return () => {
      window.removeEventListener('sale:created', handleSaleCreated);
      window.removeEventListener('stock:updated', handleStockUpdated);
      window.removeEventListener('cash-register:opened', handleCashOpened);
      window.removeEventListener('cash-register:closed', handleCashClosed);
    };
  }, [cashStatus.isOpen]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [dashboardRes, weeklyRes, cashRes, lowStockRes] = await Promise.all([
        axios.get('/reports/dashboard'),
        axios.get('/reports/sales/weekly'),
        axios.get('/reports/cash-status'),
        axios.get('/products?lowStock=true&limit=10')
      ]);
      
      console.log('📊 Dashboard data loaded:', {
        todaySales: dashboardRes.data.todaySales,
        lowStockCount: dashboardRes.data.lowStockProducts,
        topProducts: dashboardRes.data.topProducts,
        lowStockList: lowStockRes.data.products
      });
      
      setDashboard(dashboardRes.data);
      setWeeklySales(weeklyRes.data.days);
      setCashStatus(cashRes.data);
      setLowStockList(lowStockRes.data.products || []);
    } catch (error) {
      console.error('Error al cargar dashboard:', error);
      toast.error('Error al cargar dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchCashStatus = async () => {
    try {
      const res = await axios.get('/reports/cash-status');
      console.log('💰 Cash status received:', {
        isOpen: res.data.isOpen,
        cashierName: res.data.cash?.openedBy?.name,
        cashierFullName: res.data.cash?.openedBy?.fullName,
        openedAt: res.data.cash?.openedAt
      });
      setCashStatus(res.data);
    } catch (error) {
      console.error('Error al cargar estado de caja:', error);
    }
  };

  const fetchLowStockProducts = async () => {
    try {
      const res = await axios.get('/products?lowStock=true&limit=10');
      setLowStockList(res.data.products || []);
      setDashboard(prev => ({
        ...prev,
        lowStockProducts: res.data.products?.length || 0
      }));
    } catch (error) {
      console.error('Error al cargar productos con stock bajo:', error);
    }
  };

  const fetchTopProducts = async () => {
    try {
      const res = await axios.get('/reports/dashboard');
      setDashboard(prev => ({
        ...prev,
        topProducts: res.data.topProducts || []
      }));
    } catch (error) {
      console.error('Error al cargar top productos:', error);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-64">
          <p>Cargando...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          {user?.role !== 'superadmin' && (
            <button
              onClick={fetchDashboardData}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
            >
              Actualizar
            </button>
          )}
        </div>

        {/* Mensaje para Superadmin */}
        {user?.role === 'superadmin' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-blue-800 mb-2">Bienvenido, Superadministrador</h2>
            <p className="text-blue-700 mb-4">
              Como superadministrador, puedes gestionar las licencias y crear nuevos clientes para el sistema POS.
            </p>
            <div className="flex gap-4">
              <Link to="/license" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                Gestionar Licencias
              </Link>
            </div>
          </div>
        )}

        {/* Dashboard normal para otros usuarios */}
        {user?.role !== 'superadmin' && (
          <>
            {/* Panel de actividad en tiempo real para ADMIN */}
            {user?.role === 'ADMIN' && (
              <RealTimeActivity />
            )}

        {/* Cards de Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Ventas del Día */}
          <Card>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">Ventas del Día</p>
                <p className="text-2xl font-bold text-slate-900">
                  {formatCLP(dashboard.todaySales.amount)}
                </p>
                <p className="text-sm text-slate-600 mt-2">
                  {dashboard.todaySales.count} transacciones
                </p>
              </div>
              <div className="bg-primary/10 p-3 rounded-lg">
                <ShoppingCart className="text-primary" size={24} />
              </div>
            </div>
          </Card>

          {/* Estado de Caja */}
          <Card>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">Estado de Caja</p>
                {cashStatus.isOpen ? (
                  <>
                    <p className="text-2xl font-bold text-green-600">Abierta</p>
                    <p className="text-sm text-slate-600 mt-2">
                      {formatCLP(cashStatus.cash?.expectedCash || 0)} esperado
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-2xl font-bold text-slate-400">Cerrada</p>
                    <p className="text-sm text-slate-600 mt-2">Sin caja activa</p>
                  </>
                )}
              </div>
              <div className={`${cashStatus.isOpen ? 'bg-green-100' : 'bg-slate-100'} p-3 rounded-lg`}>
                <Wallet className={cashStatus.isOpen ? 'text-green-600' : 'text-slate-400'} size={24} />
              </div>
            </div>
          </Card>

          {/* Productos Críticos */}
          <Card>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">Stock Crítico</p>
                <p className="text-2xl font-bold text-danger">
                  {dashboard.lowStockProducts}
                </p>
                <p className="text-sm text-slate-600 mt-2">
                  productos con stock bajo
                </p>
              </div>
              <div className="bg-danger/10 p-3 rounded-lg">
                <AlertCircle className="text-danger" size={24} />
              </div>
            </div>
          </Card>

          {/* Top Productos */}
          <Card>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">Top Productos</p>
                <p className="text-2xl font-bold text-success">
                  {dashboard.topProducts.length}
                </p>
                <p className="text-sm text-slate-600 mt-2">
                  más vendidos hoy
                </p>
              </div>
              <div className="bg-success/10 p-3 rounded-lg">
                <TrendingUp className="text-success" size={24} />
              </div>
            </div>
          </Card>
        </div>

        {/* Gráfico de Ventas Semanales */}
        <Card>
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Calendar size={20} className="text-primary" />
            Ventas de los Últimos 7 Días
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={weeklySales}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="day" 
                tick={{ fill: '#64748b' }}
                tickLine={{ stroke: '#e5e7eb' }}
              />
              <YAxis 
                tick={{ fill: '#64748b' }}
                tickLine={{ stroke: '#e5e7eb' }}
                tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip 
                formatter={(value) => formatCLP(value)}
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="total" 
                stroke="#f97316" 
                strokeWidth={2}
                name="Ventas ($)"
                dot={{ fill: '#f97316', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Alertas de Stock Crítico */}
          <Card>
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Bell size={20} className="text-red-600" />
              Alertas de Stock Crítico
            </h2>
            {lowStockList.length > 0 ? (
              <>
                <div className="space-y-3">
                  {lowStockList.map((product) => (
                    <div 
                      key={product._id}
                      className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-md"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">{product.name}</p>
                        <p className="text-sm text-slate-500">SKU: {product.sku}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-red-600">{product.stock}</p>
                        <p className="text-xs text-slate-500">Min: {product.minStock}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <a 
                    href="/inventory?filter=lowStock" 
                    className="text-sm text-primary hover:text-primary-dark font-medium"
                  >
                    Ver todos los productos con stock bajo →
                  </a>
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-slate-400">
                <p>✅ No hay productos con stock crítico</p>
              </div>
            )}
          </Card>

          {/* Productos Más Vendidos */}
          <Card>
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <TrendingUp size={20} className="text-primary" />
              Productos Más Vendidos Hoy
            </h2>
            {dashboard.topProducts && dashboard.topProducts.length > 0 ? (
              <div className="space-y-3">
                {dashboard.topProducts.map((product, index) => (
                  <div 
                    key={product._id}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-md hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-8 h-8 bg-primary text-white rounded-full text-sm font-bold">
                        {index + 1}
                      </span>
                      <div>
                        <p className="font-medium text-slate-900">{product.name}</p>
                        <p className="text-sm text-slate-500">
                          {product.totalSold} unidades
                        </p>
                      </div>
                    </div>
                    <p className="font-semibold text-primary">
                      {formatCLP(product.revenue)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-400">
                <p>No hay ventas registradas hoy</p>
              </div>
            )}
          </Card>

          {/* Detalle de Caja Actual */}
          {cashStatus.isOpen && (
            <Card>
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Wallet size={20} className="text-primary" />
                Detalle de Caja Actual
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-slate-50 rounded-md">
                  <span className="text-slate-600">Cajero:</span>
                  <span className="font-medium">
                    {cashStatus.cash?.openedBy?.fullName || cashStatus.cash?.openedBy?.name || 'Desconocido'}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-slate-50 rounded-md">
                  <span className="text-slate-600">Hora de apertura:</span>
                  <span className="font-medium">
                    {new Date(cashStatus.cash?.openedAt).toLocaleTimeString('es-CL')}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-green-50 rounded-md">
                  <span className="text-slate-600">Monto inicial:</span>
                  <span className="font-semibold text-green-600">
                    {formatCLP(cashStatus.cash?.initialAmount || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-md">
                  <span className="text-slate-600">Ventas ({cashStatus.cash?.salesCount}):</span>
                  <span className="font-semibold text-blue-600">
                    {formatCLP(cashStatus.cash?.salesTotal || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-primary/10 rounded-md border-2 border-primary">
                  <span className="text-slate-900 font-medium">Total esperado:</span>
                  <span className="font-bold text-primary text-lg">
                    {formatCLP(cashStatus.cash?.expectedCash || 0)}
                  </span>
                </div>
              </div>
            </Card>
          )}
        </div>
        </>
        )}
      </div>
    </Layout>
  );
}

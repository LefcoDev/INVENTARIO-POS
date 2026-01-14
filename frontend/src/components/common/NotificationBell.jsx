import { useState, useEffect } from 'react';
import { Bell, AlertCircle, X, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from '../../api/axios';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';

export default function NotificationBell() {
  const { user } = useAuthStore();
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    // Superadmin no verifica stock
    if (user?.role === 'superadmin') return;
    
    checkLowStock();
    // Verificar cada 5 minutos
    const interval = setInterval(checkLowStock, 5 * 60 * 1000);
    
    // Escuchar eventos de actualización de stock
    const handleStockUpdate = () => {
      checkLowStock();
    };
    
    window.addEventListener('stockUpdated', handleStockUpdate);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('stockUpdated', handleStockUpdate);
    };
  }, []);

  const checkLowStock = async () => {
    try {
      const { data } = await axios.get('/products/low-stock');
      
      // Solo mostrar notificación si hay nuevos productos con stock bajo y ya se había verificado antes
      if (hasChecked && data.products.length > lowStockProducts.length) {
        toast.error(`¡Alerta! ${data.products.length} productos con stock bajo`, {
          duration: 5000,
          icon: '⚠️'
        });
      }
      
      setLowStockProducts(data.products);
      setHasChecked(true);
    } catch (error) {
      console.error('Error al verificar stock:', error);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowNotifications(!showNotifications)}
        className="relative p-2 hover:bg-slate-100 rounded-lg transition-colors"
      >
        <Bell size={24} className="text-slate-600" />
        {lowStockProducts.length > 0 && (
          <span className="absolute top-1 right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {lowStockProducts.length}
          </span>
        )}
      </button>

      {showNotifications && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowNotifications(false)}
          />
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-slate-200 z-50 max-h-96 overflow-y-auto">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="text-red-500" size={20} />
                <h3 className="font-semibold text-slate-900">
                  Stock Bajo
                </h3>
              </div>
              <button
                onClick={() => setShowNotifications(false)}
                className="p-1 hover:bg-slate-100 rounded"
              >
                <X size={18} />
              </button>
            </div>

            {lowStockProducts.length === 0 ? (
              <div className="p-6 text-center text-slate-500">
                <Package size={48} className="mx-auto mb-2 text-slate-300" />
                <p>No hay productos con stock bajo</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {lowStockProducts.map((product) => (
                  <Link
                    key={product._id}
                    to="/inventory"
                    onClick={() => setShowNotifications(false)}
                    className="block p-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">{product.name}</p>
                        <p className="text-sm text-slate-500">SKU: {product.sku}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded">
                            Stock: {product.stock}
                          </span>
                          <span className="text-xs text-slate-500">
                            Mín: {product.minStock}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {lowStockProducts.length > 0 && (
              <div className="p-3 bg-slate-50 border-t border-slate-200">
                <Link
                  to="/inventory"
                  onClick={() => setShowNotifications(false)}
                  className="block text-center text-sm font-medium text-primary hover:text-primary-dark"
                >
                  Ver todos en Inventario →
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

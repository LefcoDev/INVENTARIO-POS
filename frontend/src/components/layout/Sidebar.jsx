import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingCart, FileText, BarChart3, TrendingDown, RotateCcw, Building2, PackagePlus, Settings } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import axios from '../../api/axios';
import { useEffect, useState } from 'react';

export default function Sidebar() {
  const location = useLocation();
  const { user } = useAuthStore();
  const [lowStockCount, setLowStockCount] = useState(0);

  const menuItems = [
    { key: 'dashboard', path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'pos', path: '/pos', label: 'Punto de Venta', icon: ShoppingCart },
    { key: 'inventory', path: '/inventory', label: 'Inventario', icon: Package },
    { key: 'sales', path: '/sales', label: 'Historial Ventas', icon: FileText },
    { key: 'returns', path: '/returns', label: 'Devoluciones', icon: RotateCcw },
    { key: 'suppliers', path: '/suppliers', label: 'Proveedores', icon: Building2 },
    { key: 'purchases', path: '/purchases', label: 'Compras', icon: PackagePlus },
    { key: 'expenses', path: '/expenses', label: 'Gastos', icon: TrendingDown },
    { key: 'reports', path: '/reports', label: 'Reportes', icon: BarChart3 },
    { key: 'settings', path: '/settings', label: 'Configuración', icon: Settings }
  ];

  const [orderedItems, setOrderedItems] = useState(menuItems);

  useEffect(() => {
    let mounted = true;
    
    const fetchOrder = async () => {
      try {
        const { data } = await axios.get('/business-settings');
        const order = data.sidebarOrder;
        if (Array.isArray(order) && order.length > 0) {
          const ordered = order
            .map((key) => menuItems.find((it) => it.key === key))
            .filter(Boolean);
          // append any missing items
          menuItems.forEach((it) => {
            if (!ordered.find((o) => o.key === it.key)) ordered.push(it);
          });
          if (mounted) setOrderedItems(ordered);
        } else {
          if (mounted) setOrderedItems(menuItems);
        }
      } catch (error) {
        if (mounted) setOrderedItems(menuItems);
      }
    };
    
    const fetchLowStockCount = async () => {
      try {
        const { data } = await axios.get('/products/low-stock');
        if (mounted) {
          setLowStockCount(data.count || 0);
        }
      } catch (error) {
        // Silently fail
      }
    };
    
    fetchOrder();
    fetchLowStockCount();

    const onUpdate = () => fetchOrder();
    const onStockUpdate = () => fetchLowStockCount();
    
    window.addEventListener('sidebarOrderUpdated', onUpdate);
    window.addEventListener('stockUpdated', onStockUpdate);

    return () => { 
      mounted = false; 
      window.removeEventListener('sidebarOrderUpdated', onUpdate);
      window.removeEventListener('stockUpdated', onStockUpdate);
    };
  }, []);

  // Filtrar menú según rol/panels del usuario
  const filteredMenu = menuItems.filter((item) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    // if user has explicit panels list, only show those
    if (Array.isArray(user.panels) && user.panels.length > 0) {
      return user.panels.includes(item.key);
    }
    // default for non-admins without panels: show dashboard and pos
    return ['dashboard', 'pos'].includes(item.key);
  });

  const isActive = (path) => location.pathname === path;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-screen">
      <nav className="p-4 space-y-2">
        {orderedItems
          .filter((it) => filteredMenu.some((f) => f.key === it.key))
          .map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                isActive(item.path)
                  ? 'bg-primary text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}>
              <Icon size={20} />
              <span className="font-medium">{item.label}</span>
              {item.key === 'inventory' && lowStockCount > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                  {lowStockCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

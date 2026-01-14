import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingCart, FileText, BarChart3, TrendingDown, RotateCcw, Building2, PackagePlus, Settings, Shield, Users } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import axios from '../../api/axios';
import { useEffect, useState } from 'react';

export default function Sidebar() {
  const location = useLocation();
  const { user, tenant } = useAuthStore();
  const [lowStockCount, setLowStockCount] = useState(0);

  const menuItems = [
    { key: 'dashboard', path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, moduleKey: 'sales' },
    { key: 'pos', path: '/pos', label: 'Punto de Venta', icon: ShoppingCart, moduleKey: 'sales' },
    { key: 'inventory', path: '/inventory', label: 'Inventario', icon: Package, moduleKey: 'inventory' },
    { key: 'sales', path: '/sales', label: 'Historial Ventas', icon: FileText, moduleKey: 'sales' },
    { key: 'returns', path: '/returns', label: 'Devoluciones', icon: RotateCcw, moduleKey: 'returns' },
    { key: 'suppliers', path: '/suppliers', label: 'Proveedores', icon: Building2, moduleKey: 'suppliers' },
    { key: 'purchases', path: '/purchases', label: 'Compras', icon: PackagePlus, moduleKey: 'purchase_orders' },
    { key: 'expenses', path: '/expenses', label: 'Gastos', icon: TrendingDown, moduleKey: 'expenses' },
    { key: 'reports', path: '/reports', label: 'Reportes', icon: BarChart3, moduleKey: 'advanced_reports' },
    { key: 'settings', path: '/settings', label: 'Configuración', icon: Settings },
    { key: 'tenant-management', path: '/tenant-management', label: 'Gestión de Cuentas', icon: Users, superAdminOnly: true },
    { key: 'license', path: '/license', label: 'Licencias', icon: Shield, superAdminOnly: true }
  ];

  const [orderedItems, setOrderedItems] = useState(menuItems);

  useEffect(() => {
    let mounted = true;
    
    // Superadmin no necesita cargar configuración ni stock
    if (user?.role === 'superadmin') {
      setOrderedItems(menuItems);
      return;
    }
    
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
  }, [tenant]); // Re-ejecutar cuando cambie el tenant

  // Filtrar menú según rol y módulos del tenant
  const filteredMenu = menuItems.filter((item) => {
    if (!user) return false;
    
    // Superadmin ve Licencias y Gestión de Cuentas
    if (user.role === 'superadmin') {
      return item.key === 'license' || item.key === 'tenant-management';
    }
    
    // Solo superadmin puede ver items marcados como superAdminOnly
    if (item.superAdminOnly) {
      return false;
    }
    
    // Verificar módulos del tenant si el item tiene moduleKey
    if (item.moduleKey && tenant && tenant.modules) {
      const module = tenant.modules[item.moduleKey];
      if (!module || !module.enabled) {
        return false;
      }
    }
    
    // Si el usuario tiene panels definidos (admin o usuario normal), respetarlos
    if (Array.isArray(user.panels) && user.panels.length > 0) {
      return user.panels.includes(item.key);
    }
    
    // Si es admin sin panels definidos, mostrar todo (excepto superAdminOnly)
    if (user.role === 'admin') {
      return true;
    }
    
    // Para otros usuarios sin panels: solo dashboard y pos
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

import { useEffect, useState, useRef } from 'react';
import axios from '../api/axios';
import Button from '../components/common/Button';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '../store/authStore';

const DEFAULT_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', module: 'sales' },
  { key: 'pos', label: 'Punto de Venta', module: 'sales' },
  { key: 'inventory', label: 'Inventario', module: 'inventory' },
  { key: 'sales', label: 'Historial Ventas', module: 'sales' },
  { key: 'returns', label: 'Devoluciones', module: 'returns' },
  { key: 'suppliers', label: 'Proveedores', module: 'suppliers' },
  { key: 'purchases', label: 'Compras', module: 'purchase_orders' },
  { key: 'expenses', label: 'Gastos', module: 'expenses' },
  { key: 'reports', label: 'Reportes', module: 'advanced_reports' },
  { key: 'settings', label: 'Configuración', module: null } // Siempre visible
];

export default function SidebarOrderPanel() {
  const [items, setItems] = useState([]);
  const [availableItems, setAvailableItems] = useState([]);
  const { user, tenant } = useAuthStore();
  const dragItem = useRef();
  const dragOverItem = useRef();
  const [loading, setLoading] = useState(false);
  const [loadingModules, setLoadingModules] = useState(true);

  useEffect(() => {
    fetchAvailableModules();
  }, [tenant]); // Re-ejecutar cuando cambie el tenant

  const fetchAvailableModules = async () => {
    try {
      // Si es superadmin, mostrar todos
      if (user?.role === 'superadmin') {
        setAvailableItems(DEFAULT_ITEMS);
        fetchOrder(DEFAULT_ITEMS);
        setLoadingModules(false);
        return;
      }

      // Usar tenant desde el store
      if (!tenant || !tenant.modules) {
        // Si no hay módulos, mostrar solo dashboard y configuración
        const basicItems = DEFAULT_ITEMS.filter(item => !item.module);
        setAvailableItems(basicItems);
        fetchOrder(basicItems);
        setLoadingModules(false);
        return;
      }

      // Filtrar items según módulos habilitados
      const filtered = DEFAULT_ITEMS.filter(item => {
        // Siempre mostrar items sin módulo requerido (dashboard, configuración)
        if (!item.module) return true;
        // Verificar si el módulo está habilitado
        return tenant.modules[item.module]?.enabled === true;
      });

      setAvailableItems(filtered);
      fetchOrder(filtered);
    } catch (error) {
      console.error('Error al obtener módulos:', error);
      // En caso de error, mostrar items básicos
      const basicItems = DEFAULT_ITEMS.filter(item => !item.module);
      setAvailableItems(basicItems);
      fetchOrder(basicItems);
    } finally {
      setLoadingModules(false);
    }
  };

  const fetchOrder = async (availableItemsList) => {
    try {
      const { data } = await axios.get('/business-settings');
      const order = data.sidebarOrder;
      if (Array.isArray(order) && order.length > 0) {
        const ordered = order
          .map((key) => availableItemsList.find((it) => it.key === key))
          .filter(Boolean);
        // append any missing items from available
        availableItemsList.forEach((it) => {
          if (!ordered.find((o) => o.key === it.key)) ordered.push(it);
        });
        setItems(ordered);
      } else {
        setItems(availableItemsList);
      }
    } catch (error) {
      setItems(availableItemsList);
    }
  };

  const handleDragStart = (index) => {
    dragItem.current = index;
  };

  const handleDragEnter = (index) => {
    dragOverItem.current = index;
    const listCopy = [...items];
    const dragItemContent = listCopy[dragItem.current];
    listCopy.splice(dragItem.current, 1);
    listCopy.splice(dragOverItem.current, 0, dragItemContent);
    dragItem.current = dragOverItem.current;
    dragOverItem.current = null;
    setItems(listCopy);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const sidebarOrder = items.map((i) => i.key);
      await axios.put('/business-settings', { sidebarOrder });
      setLoading(false);
      // notify other parts of the app to refresh sidebar order
      try { window.dispatchEvent(new Event('sidebarOrderUpdated')); } catch (e) {}
      toast.success('Orden guardado exitosamente');
    } catch (error) {
      setLoading(false);
      toast.error('Error al guardar el orden');
    }
  };

  if (loadingModules) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Cargando paneles disponibles...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-lg font-medium mb-3">Ordenar panel izquierdo</h2>
      <p className="text-sm text-slate-600 mb-4">Arrastra y suelta los elementos para reordenar el sidebar.</p>

      {items.length === 0 ? (
        <div className="text-center p-8 bg-gray-50 rounded-md">
          <p className="text-gray-600">No hay paneles disponibles para ordenar.</p>
        </div>
      ) : (
        <>
          <ul className="space-y-2">
            {items.map((item, idx) => (
              <li
                key={item.key}
                draggable
                onDragStart={() => handleDragStart(idx)}
                onDragEnter={() => handleDragEnter(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDragEnd={() => { dragItem.current = null; dragOverItem.current = null; }}
                className="p-3 bg-white border rounded-md cursor-grab flex items-center justify-between"
              >
                <span>{item.label}</span>
                <span className="text-xs text-slate-400">⇅</span>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <Button variant="primary" onClick={handleSave} disabled={loading}>
              {loading ? 'Guardando...' : 'Guardar orden'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

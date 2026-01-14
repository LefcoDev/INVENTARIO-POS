import { useEffect, useState, useRef } from 'react';
import axios from '../api/axios';
import Button from '../components/common/Button';
import { toast } from 'react-hot-toast';

const DEFAULT_ITEMS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'pos', label: 'Punto de Venta' },
  { key: 'inventory', label: 'Inventario' },
  { key: 'sales', label: 'Historial Ventas' },
  { key: 'returns', label: 'Devoluciones' },
  { key: 'suppliers', label: 'Proveedores' },
  { key: 'purchases', label: 'Compras' },
  { key: 'expenses', label: 'Gastos' },
  { key: 'reports', label: 'Reportes' },
  { key: 'settings', label: 'Configuración' }
];

export default function SidebarOrderPanel() {
  const [items, setItems] = useState(DEFAULT_ITEMS);
  const dragItem = useRef();
  const dragOverItem = useRef();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchOrder();
  }, []);

  const fetchOrder = async () => {
    try {
      const { data } = await axios.get('/business-settings');
      const order = data.sidebarOrder;
      if (Array.isArray(order) && order.length > 0) {
        const ordered = order
          .map((key) => DEFAULT_ITEMS.find((it) => it.key === key))
          .filter(Boolean);
        // append any missing items
        DEFAULT_ITEMS.forEach((it) => {
          if (!ordered.find((o) => o.key === it.key)) ordered.push(it);
        });
        setItems(ordered);
      } else {
        setItems(DEFAULT_ITEMS);
      }
    } catch (error) {
      setItems(DEFAULT_ITEMS);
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

  return (
    <div>
      <h2 className="text-lg font-medium mb-3">Ordenar panel izquierdo</h2>
      <p className="text-sm text-slate-600 mb-4">Arrastra y suelta los elementos para reordenar el sidebar.</p>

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
        <Button variant="primary" onClick={handleSave} disabled={loading}>{loading ? 'Guardando...' : 'Guardar orden'}</Button>
      </div>
    </div>
  );
}

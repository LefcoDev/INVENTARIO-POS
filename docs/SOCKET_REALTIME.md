# Sistema de Sincronización en Tiempo Real - Socket.IO

## ✅ Implementación Completa

Se ha implementado un sistema completo de comunicación en tiempo real usando Socket.IO entre el backend (Node.js/Express) y el frontend (React).

## 🎯 Funcionalidades Implementadas

### Backend

1. **Servidor Socket.IO configurado** (`backend/server.js`)
   - Autenticación JWT en handshake
   - Rooms por usuario y rol (user:id, role:admin, all)
   - Logs de conexiones/desconexiones

2. **Event Bus centralizado** (`backend/utils/socketEvents.js`)
   - Emisión centralizada de eventos
   - Notificaciones a admins
   - Alertas de stock bajo

3. **Controladores instrumentados**
   - ✅ `productController.js`: Emite eventos de productos (created, updated, deleted) y stock
   - ✅ `saleController.js`: Emite eventos de ventas
   - Listos para agregar: categorías, cajas, órdenes de compra

### Frontend

1. **SocketProvider** (`frontend/src/context/SocketProvider.jsx`)
   - Conexión automática con token JWT
   - Manejo de reconexión automática
   - Toasts visuales para eventos importantes
   - Emite eventos a componentes vía CustomEvents

2. **Integración en App** (`frontend/src/App.jsx`)
   - SocketProvider envuelve toda la aplicación
   - Disponible en todos los componentes via `useSocket()`

3. **Componentes actualizados**
   - ✅ `Inventory.jsx`: Se refresca automáticamente al recibir eventos de productos/categorías

## 📡 Eventos Disponibles

### Productos
- `product:created` - Nuevo producto creado
- `product:updated` - Producto actualizado
- `product:deleted` - Producto eliminado
- `stock:updated` - Stock actualizado
- `stock:low` - Alerta de stock bajo (solo admin)

### Ventas
- `sale:created` - Nueva venta registrada
- `sale:notification` - Notificación de venta (solo admin)

### Categorías
- `category:created` - Nueva categoría
- `category:updated` - Categoría actualizada
- `category:deleted` - Categoría eliminada

### Caja
- `cash-register:opened` - Caja abierta (solo admin)
- `cash-register:closed` - Caja cerrada (solo admin)

### Órdenes de Compra
- `purchase-order:created` - Nueva orden
- `purchase-order:received` - Orden recibida

### Sistema
- `notification` - Notificación personal
- `notification:broadcast` - Notificación a todos
- `admin:alert` - Alerta para admins
- `user:connected` - Usuario conectado (solo admin)
- `user:disconnected` - Usuario desconectado (solo admin)

## 🚀 Cómo Usar

### En cualquier componente

```jsx
import { useSocket } from '../context/SocketProvider';

function MiComponente() {
  const { socket, connected, events } = useSocket();
  
  // Mostrar estado de conexión
  console.log('Conectado:', connected);
  
  // Escuchar eventos via CustomEvents del window
  useEffect(() => {
    const handleEvent = (event) => {
      console.log('Evento recibido:', event.detail);
      // Actualizar estado local
    };
    
    window.addEventListener('product:updated', handleEvent);
    return () => window.removeEventListener('product:updated', handleEvent);
  }, []);
  
  return <div>Socket Status: {connected ? '🟢' : '🔴'}</div>;
}
```

### Emitir eventos desde backend

```javascript
const socketEvents = require('../utils/socketEvents');

// Después de crear/actualizar/eliminar
socketEvents.emitProductCreated(product);
socketEvents.emitProductUpdated(product);
socketEvents.emitProductDeleted(productId);
socketEvents.emitStockUpdated(product, movement);
socketEvents.emitSaleCreated(sale);
```

## 🔐 Seguridad

- ✅ Autenticación JWT en handshake
- ✅ Validación de token en cada conexión
- ✅ Rooms separadas por rol
- ✅ Eventos sensibles solo para admins
- ✅ Logs de todas las conexiones

## 🎨 Experiencia de Usuario

### Para Usuarios Normales
- Ven cambios en productos/inventario en tiempo real
- Notificaciones visuales de cambios importantes
- Sincronización automática sin recargar página

### Para Administradores
- Todo lo anterior +
- Notificaciones de ventas en tiempo real
- Alertas de stock bajo
- Ver quién está conectado/desconectado
- Notificaciones de cajas abiertas/cerradas

## 📊 Dashboard en Tiempo Real (Próximos pasos)

Para el admin, puedes crear un dashboard que muestre:

```jsx
function AdminDashboard() {
  const { events } = useSocket();
  
  return (
    <div>
      <h2>Actividad en Tiempo Real</h2>
      <div>
        {events.slice(-10).reverse().map((event, i) => (
          <div key={i}>
            {event.type} - {new Date(event.timestamp).toLocaleTimeString()}
          </div>
        ))}
      </div>
    </div>
  );
}
```

## 🧪 Probar el Sistema

1. **Reiniciar backend**:
   ```bash
   cd backend
   npm start
   ```

2. **Reiniciar frontend**:
   ```bash
   cd frontend
   npm run dev
   ```

3. **Abrir dos navegadores**:
   - Browser 1: Login como admin
   - Browser 2: Login como usuario normal

4. **Hacer cambios**:
   - En Browser 2: Crear/editar un producto
   - En Browser 1: Ver notificación instantánea
   - En ambos: Ver actualización en lista de productos

## 📝 Próximos Pasos Sugeridos

1. ✅ Integrar en más componentes (POS, Sales, Dashboard)
2. ✅ Panel de actividad en tiempo real para admin
3. ✅ Notificaciones persistentes (guardar en BD)
4. ✅ Sonidos para alertas importantes
5. ✅ Indicador visual de usuarios conectados
6. ✅ Chat entre usuarios (opcional)

## 🐛 Troubleshooting

### Socket no conecta
- Verificar que el token esté en localStorage
- Verificar que VITE_API_URL esté configurado
- Revisar consola del navegador para errores

### Eventos no llegan
- Verificar que socketEvents.initialize(io) se llama en server.js
- Verificar que los controladores importan socketEvents
- Revisar logs del backend

### Múltiples notificaciones
- Verificar que no haya múltiples instancias de SocketProvider
- Limpiar listeners al desmontar componentes

## 🔧 Variables de Entorno

### Backend (.env)
```env
JWT_SECRET=tu_secreto_jwt
FRONTEND_URL=http://localhost:5173
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000/api
```

## 📚 Recursos

- [Socket.IO Documentation](https://socket.io/docs/v4/)
- [Socket.IO Client API](https://socket.io/docs/v4/client-api/)
- [Rooms Documentation](https://socket.io/docs/v4/rooms/)

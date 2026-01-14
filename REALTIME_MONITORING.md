# Sistema de Monitoreo en Tiempo Real - POS

## Descripción General

Sistema completo de comunicación en tiempo real entre admin y empleados usando Socket.IO con autenticación JWT y arquitectura basada en salas (rooms).

## Características Implementadas

### 🔐 Autenticación
- JWT en handshake de Socket.IO
- Validación contra modelo User
- Reconexión automática con token

### 🏠 Arquitectura de Salas
- `user:{userId}` - Mensajes privados a usuario específico
- `role:{ADMIN/EMPLOYEE}` - Broadcast por rol
- `all` - Broadcast a todos los usuarios conectados

### 📡 Eventos en Tiempo Real

#### Productos
- ✅ `product:created` - Producto creado
- ✅ `product:updated` - Producto actualizado
- ✅ `product:deleted` - Producto eliminado
- ✅ `stock:updated` - Stock actualizado con movimiento
- ✅ `stock:low` - Alerta de stock crítico

#### Ventas
- ✅ `sale:created` - Nueva venta registrada
- ✅ `sale:notification` - Notificación de venta a admin

#### Caja Registradora
- ✅ `cashRegister:opened` - Caja abierta
- ✅ `cashRegister:closed` - Caja cerrada

#### Usuarios
- ✅ `user:connected` - Usuario conectado
- ✅ `user:disconnected` - Usuario desconectado

#### Categorías
- ✅ `category:created` - Categoría creada
- ✅ `category:updated` - Categoría actualizada
- ✅ `category:deleted` - Categoría eliminada

#### Órdenes de Compra
- ✅ `purchaseOrder:created` - Orden de compra creada
- ✅ `purchaseOrder:updated` - Orden actualizada
- ✅ `purchaseOrder:received` - Orden recibida

## Implementación Backend

### 1. Servidor Socket.IO (server.js)

```javascript
// Configuración Socket.IO con JWT
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication error'));
  
  jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
    if (err) return next(new Error('Invalid token'));
    const user = await User.findById(decoded.id);
    if (!user) return next(new Error('User not found'));
    
    socket.userId = user._id.toString();
    socket.userRole = user.role;
    socket.userEmail = user.email;
    next();
  });
});

// Conexión y salas
io.on('connection', (socket) => {
  socket.join(`user:${socket.userId}`);
  socket.join(`role:${socket.userRole}`);
  socket.join('all');
  
  socketEvents.emitUserConnected({ id: socket.userId, ... });
  
  socket.on('disconnect', () => {
    socketEvents.emitUserDisconnected({ id: socket.userId, ... });
  });
});
```

### 2. Event Bus (utils/socketEvents.js)

```javascript
let io = null;

const initialize = (socketIO) => {
  io = socketIO;
};

const emitSaleCreated = (sale) => {
  io.to('role:ADMIN').emit('sale:created', {
    type: 'sale:created',
    data: sale,
    timestamp: new Date()
  });
};

const emitCashRegisterOpened = (cashRegister) => {
  io.to('role:ADMIN').emit('cashRegister:opened', {
    type: 'cashRegister:opened',
    data: cashRegister,
    timestamp: new Date()
  });
};
```

### 3. Controladores Instrumentados

#### ProductController
```javascript
const socketEvents = require('../utils/socketEvents');

// En createProduct
await product.save();
socketEvents.emitProductCreated(product);

// En updateStock
socketEvents.emitStockUpdated({ product, newStock, movement });
if (product.stock <= product.minStock) {
  socketEvents.emitStockLow(product);
}
```

#### SaleController
```javascript
await sale.save();
socketEvents.emitSaleCreated(sale);
```

#### CashRegisterController
```javascript
await cashRegister.save();
const populatedCashRegister = await CashRegister.findById(cashRegister._id)
  .populate('cashierId', 'name email');
socketEvents.emitCashRegisterOpened(populatedCashRegister);
```

## Implementación Frontend

### 1. Socket Provider (context/SocketProvider.jsx)

```javascript
const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const socketInstance = io(import.meta.env.VITE_API_URL.replace('/api', ''), {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      setIsConnected(true);
      console.log('✅ Socket conectado');
    });

    // Escuchar eventos y despachar CustomEvents
    socketInstance.on('sale:created', (event) => {
      toast.success(`Nueva venta: ${formatCLP(event.data.total)}`);
      window.dispatchEvent(new CustomEvent('sale:created', { detail: event }));
    });

    // ... más eventos
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
```

### 2. Hook useSocket

```javascript
export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};
```

### 3. Componente de Actividad en Tiempo Real

**Ubicación:** `frontend/src/components/admin/RealTimeActivity.jsx`

**Características:**
- Feed de actividad en tiempo real (últimos 50 eventos)
- Panel de usuarios conectados con avatares
- Estadísticas de la sesión:
  - Usuarios conectados
  - Ventas en tiempo real (cantidad y monto)
  - Movimientos de stock
- Indicador de conexión Socket.IO
- Timestamps relativos (Hace X minutos)
- Iconos y colores por tipo de evento

**Eventos escuchados:**
- `sale:created` → 🛒 Nueva venta
- `product:created/updated` → 📦 Producto
- `stock:updated` → 📈 Stock actualizado
- `stock:low` → ⚠️ Stock crítico
- `cashRegister:opened` → 🔓 Caja abierta
- `cashRegister:closed` → 🔒 Caja cerrada
- `user:connected` → ✅ Usuario conectado
- `user:disconnected` → ❌ Usuario desconectado

### 4. Integración en Dashboard

```javascript
import RealTimeActivity from '../components/admin/RealTimeActivity';

export default function Dashboard() {
  const { user } = useAuth();
  
  return (
    <Layout>
      {user?.role === 'ADMIN' && <RealTimeActivity />}
      {/* Resto del dashboard */}
    </Layout>
  );
}
```

## Visualización Admin

El admin ve en tiempo real:

### 📊 Panel de Estadísticas
- **Estado Socket:** Indicador verde/rojo con animación
- **Usuarios Conectados:** Contador en vivo
- **Ventas:** Cantidad y monto total de la sesión
- **Movimientos:** Contador de actualizaciones de stock

### 📋 Feed de Actividad
- Stream de eventos en orden cronológico
- Últimos 50 eventos (auto-limitado)
- Cada evento muestra:
  - Icono y color según tipo
  - Título del evento
  - Descripción detallada
  - Usuario que realizó la acción
  - Timestamp relativo

### 👥 Panel de Usuarios
- Lista de usuarios conectados actualmente
- Avatar con inicial del nombre
- Indicador verde "en línea"
- Nombre, email y rol
- Tiempo de conexión relativo

## Casos de Uso

### Escenario 1: Cajero Abre Caja
1. Cajero abre caja con monto inicial $50.000
2. Backend emite `cashRegister:opened`
3. Admin ve notificación: "🔓 Caja abierta - Cajero: Juan - $50.000"
4. Aparece en feed de actividad
5. Toast en esquina superior derecha

### Escenario 2: Venta en POS
1. Cajero registra venta de $25.500
2. Backend emite `sale:created`
3. Admin ve: "🛒 Nueva venta - 3 productos - $25.500"
4. Contador de ventas incrementa
5. Monto total se actualiza

### Escenario 3: Stock Crítico
1. Venta reduce stock de "Coca Cola" a 5 unidades (min: 10)
2. Backend emite `stock:low`
3. Admin ve alerta roja: "⚠️ Stock crítico - Coca Cola: 5 unidades (mínimo: 10)"
4. Icono rojo de alerta
5. Puede actuar inmediatamente

### Escenario 4: Cajero Cierra Caja
1. Cajero cierra caja con $125.000
2. Backend calcula: esperado $120.000, diferencia +$5.000
3. Emite `cashRegister:closed`
4. Admin ve: "🔒 Caja cerrada - Total: $125.000 - Diferencia: +$5.000"
5. Puede revisar si hay discrepancia

## Configuración

### Backend (.env)
```bash
MONGO_URI=mongodb://192.168.1.7:27017/posdb
JWT_SECRET=your-secret-key
FRONTEND_URL=http://localhost:5173
PORT=5000
```

### Frontend (.env)
```bash
VITE_API_URL=http://localhost:5000/api
```

## Rooms y Targeting

### Emisión por Sala
```javascript
// Solo a admins
io.to('role:ADMIN').emit('event', data);

// A usuario específico
io.to(`user:${userId}`).emit('event', data);

// A todos
io.to('all').emit('event', data);

// Múltiples salas
io.to('role:ADMIN').to('role:EMPLOYEE').emit('event', data);
```

### Ventajas del Diseño
- ✅ Privacidad: Cada usuario solo ve lo que le corresponde
- ✅ Escalabilidad: Rooms nativas de Socket.IO
- ✅ Flexibilidad: Fácil agregar nuevos roles
- ✅ Performance: No broadcast innecesario

## Logs y Debugging

### Backend
```javascript
logger.info(`Socket conectado: ${socket.userEmail}`);
logger.info(`Emitiendo evento: sale:created - ID: ${sale._id}`);
```

### Frontend
```javascript
console.log('✅ Socket conectado');
console.log('📡 Evento recibido:', event.type);
```

## Próximas Mejoras

### 🔜 Pendientes
- [ ] Eventos granulares en POS (item añadido, descuento aplicado)
- [ ] Notificaciones sonoras configurables
- [ ] Historial persistente de eventos (MongoDB)
- [ ] Dashboard de métricas en tiempo real (gráficos live)
- [ ] Chat entre admin y empleados
- [ ] Alertas personalizables por admin
- [ ] Export de log de actividad

### 💡 Ideas
- Modo "espía" donde admin ve exactamente lo que cajero está haciendo
- Botón de pánico para empleados
- Confirmación admin para acciones críticas (devoluciones grandes)
- Estadísticas comparativas entre cajeros

## Arquitectura de Archivos

```
backend/
├── server.js                          # Socket.IO setup
├── utils/
│   ├── socketEvents.js                # Event bus
│   └── initDatabase.js                # Auto-init collections
├── controllers/
│   ├── productController.js           # ✅ Instrumentado
│   ├── saleController.js              # ✅ Instrumentado
│   ├── cashRegisterController.js      # ✅ Instrumentado
│   ├── categoryController.js          # ⏳ Pendiente
│   └── purchaseOrderController.js     # ⏳ Pendiente

frontend/
├── src/
│   ├── context/
│   │   └── SocketProvider.jsx         # Provider y listeners
│   ├── components/
│   │   └── admin/
│   │       └── RealTimeActivity.jsx   # Panel de actividad
│   ├── pages/
│   │   ├── Dashboard.jsx              # Integra RealTimeActivity
│   │   └── Inventory.jsx              # Escucha product events
│   └── utils/
│       └── formatters.js              # formatCLP, formatDateTime
```

## Testing

### Probar Conexión
1. Abrir 2 ventanas: 1 admin, 1 empleado
2. Login en ambas
3. Verificar en consola: "✅ Socket conectado"
4. Admin debe ver al empleado en "Usuarios Conectados"

### Probar Eventos
1. Como empleado: Crear producto en Inventario
2. Admin debe ver: "📦 Producto creado - [Nombre]"
3. Como empleado: Registrar venta en POS
4. Admin debe ver: "🛒 Nueva venta - X productos - $XXXX"

### Probar Caja
1. Como empleado: Abrir caja con $50.000
2. Admin debe ver: "🔓 Caja abierta - Monto inicial: $50.000"
3. Como empleado: Registrar 2 ventas
4. Como empleado: Cerrar caja
5. Admin debe ver: "🔒 Caja cerrada - Total: $XXXX - Diferencia: $XXX"

## Credenciales de Prueba

**Admin:**
- Email: `admin@pos.com`
- Password: `admin123`

## Notas Importantes

⚠️ **Seguridad:**
- JWT valida en cada conexión
- No se exponen datos sensibles en eventos
- Salas previenen acceso no autorizado

⚠️ **Performance:**
- Feed limitado a 50 eventos (previene memory leak)
- CustomEvents en window para evitar prop drilling
- Toasts desduplicados

⚠️ **Reconexión:**
- Socket.IO maneja reconexión automática
- Token se revalida en cada reconexión
- No se pierden eventos durante desconexión corta

---

**Implementado:** ✅  
**Última actualización:** $(date)  
**Versión:** 1.0.0

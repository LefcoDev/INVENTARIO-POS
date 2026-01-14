# ESPECIFICACION_TECNICA_POS_INVENTARIO.md

## 1. Resumen del Proyecto

Desarrollo de un sistema de Punto de Venta (POS) y Gestión de Inventario optimizado para PYMES en Chile. El sistema debe funcionar como una aplicación de escritorio (prioridad) mediante Electron y ser accesible vía web. La arquitectura es cliente-servidor con una base de datos centralizada en la nube (MongoDB Atlas).

**Objetivo:** Proveer una herramienta rápida, visualmente limpia y simple para controlar ventas y stock en tiempo real.

**Alcance MVP:**
- Gestión completa de inventario (CRUD)
- Punto de venta con lectura de código de barras
- Control de stock en tiempo real
- Reportes básicos de ventas
- Sistema de usuarios con roles

---

## 2. Stack Tecnológico

### 2.1. Backend (API REST)
* **Runtime:** Node.js v18+
* **Framework:** Express.js v4.18+
* **Logging:** Morgan (formato 'dev')
* **Dev Tools:** Nodemon (para hot-reloading)
* **Seguridad:** Helmet, CORS
* **Autenticación:** JWT (jsonwebtoken) + bcryptjs
* **Validación:** Express-validator o Joi
* **Variables de Entorno:** dotenv

### 2.2. Frontend (UI Web & Desktop View)
* **Core:** React 18+ (inicializado con Vite)
* **Estilos:** TailwindCSS v3.x
* **Iconografía:** Lucide-React **REGLA ESTRICTA: NO USAR EMOJIS**
* **Estado Global:** Zustand (preferido por simplicidad)
* **Cliente HTTP:** Axios
* **Notificaciones:** React-Hot-Toast (estilo minimalista)
* **Enrutamiento:** React Router DOM v6
* **Formularios:** React Hook Form (opcional, para validación)

### 2.3. Desktop Wrapper
* **Tecnología:** Electron.js v28+
* **Builder:** Electron-Builder (para empaquetado)
* **Función:** Cargar la URL de producción (Web) o servir los archivos estáticos del build de React (`dist/`) para una experiencia nativa

### 2.4. Base de Datos
* **Servicio:** MongoDB Atlas (Free Tier M0 - 512MB)
* **Driver:** Mongoose ODM v8+
* **Hosting:** Cluster en región AWS São Paulo (más cercana a Chile)

---

## 3. Configuración Regional y Reglas de Diseño

### 3.1. Localización Chile (Hardcoded Rules)

#### 3.1.1. Moneda
* **Símbolo:** Peso Chileno (CLP)
* **Formato Visual:** `$ 1.500` (símbolo peso, espacio, separador de miles con punto, sin decimales)
* **Tipo de Dato:** Integer (sin decimales)
* **Ejemplo Código:**
```javascript
const formatCLP = (amount) => {
  return `$ ${amount.toLocaleString('es-CL')}`;
};
```

#### 3.1.2. Impuestos
* **IVA:** 19% (fijo)
* **Comportamiento:** Los precios se ingresan y muestran con IVA incluido (Bruto)
* **Cálculo Interno:**
  - Precio Neto = Precio Bruto / 1.19
  - IVA = Precio Neto * 0.19
* **Uso:** El desglose de IVA se calcula solo para reportes contables, no se muestra en POS

#### 3.1.3. Fecha y Hora
* **Zona Horaria:** `America/Santiago` (UTC-4 o UTC-3 según DST)
* **Formato Fecha:** DD/MM/YYYY
* **Formato Hora:** HH:MM (24 horas)
* **Librería:** date-fns o Luxon configurado para `es-CL`

### 3.2. Reglas de Interfaz (UI/UX)

#### 3.2.1. Paleta de Colores
```javascript
// tailwind.config.js
colors: {
  primary: '#2563eb',    // blue-600
  secondary: '#64748b',  // slate-500
  success: '#16a34a',    // green-600
  danger: '#dc2626',     // red-600
  warning: '#ea580c',    // orange-600
  background: '#f8fafc', // slate-50
}
```

#### 3.2.2. Principios de Diseño
* **Minimalismo:** Interfaces limpias sin elementos decorativos innecesarios
* **Espaciado:** Consistente usando la escala de Tailwind (4, 6, 8, 12, 16px)
* **Contraste:** Ratio mínimo 4.5:1 para textos
* **Tipografía:** Inter o system-ui como fallback
* **Tamaños de Fuente:**
  - Títulos: `text-2xl` (24px)
  - Subtítulos: `text-lg` (18px)
  - Cuerpo: `text-base` (16px)
  - Pequeño: `text-sm` (14px)

#### 3.2.3. Componentes Estándar
* **Cards:** `bg-white rounded-lg shadow-sm border border-slate-200 p-6`
* **Buttons:**
  - Primario: `bg-blue-600 hover:bg-blue-700 text-white`
  - Secundario: `bg-slate-200 hover:bg-slate-300 text-slate-800`
  - Peligro: `bg-red-600 hover:bg-red-700 text-white`
* **Inputs:** `border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500`
* **Tables:** Zebra striping con `even:bg-slate-50`

#### 3.2.4. Prohibiciones Estrictas
* ❌ NO usar `alert()`, `confirm()` o `prompt()` nativos del navegador
* ❌ NO usar emojis en ninguna parte de la interfaz (usar Lucide icons)
* ❌ NO crear animaciones complejas o innecesarias (máximo: `transition-colors duration-200`)
* ❌ NO usar librerías de UI pesadas como Material-UI o Ant Design
* ❌ NO implementar dark mode en MVP (agregar después si se requiere)
* ❌ NO usar inline styles, solo clases de Tailwind

#### 3.2.5. Feedback al Usuario
* **Notificaciones:** Usar React-Hot-Toast con duración de 3 segundos
  - Success: Icono Check, fondo verde
  - Error: Icono X, fondo rojo
  - Warning: Icono Alert Triangle, fondo naranja
* **Loading States:** Spinner simple (icon-loader-2 con animación rotate)
* **Estados Vacíos:** Mensaje claro con icono y acción sugerida

---

## 4. Modelo de Datos (Mongoose Schemas)

### 4.1. User (Usuarios)
```javascript
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'El nombre es obligatorio'],
    trim: true,
    maxlength: 100
  },
  email: {
    type: String,
    required: [true, 'El email es obligatorio'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Email inválido']
  },
  password: {
    type: String,
    required: [true, 'La contraseña es obligatoria'],
    minlength: 6
  },
  role: {
    type: String,
    enum: ['admin', 'cajero'],
    default: 'cajero'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: Date
}, {
  timestamps: true
});

// Índices
UserSchema.index({ email: 1 });

// No devolver password en queries
UserSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  }
});
```

### 4.2. Product (Inventario)
```javascript
const ProductSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'El nombre es obligatorio'],
    trim: true,
    maxlength: 200
  },
  sku: {
    type: String,
    required: [true, 'El SKU es obligatorio'],
    unique: true,
    trim: true,
    uppercase: true
  },
  category: {
    type: String,
    required: [true, 'La categoría es obligatoria'],
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'El precio es obligatorio'],
    min: [0, 'El precio no puede ser negativo']
  },
  cost: {
    type: Number,
    required: [true, 'El costo es obligatorio'],
    min: [0, 'El costo no puede ser negativo']
  },
  stock: {
    type: Number,
    required: true,
    default: 0,
    min: [0, 'El stock no puede ser negativo']
  },
  minStock: {
    type: Number,
    default: 5,
    min: [0, 'El stock mínimo no puede ser negativo']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Índices para búsqueda rápida
ProductSchema.index({ sku: 1 });
ProductSchema.index({ name: 'text' });
ProductSchema.index({ category: 1 });
ProductSchema.index({ isActive: 1 });

// Virtual para verificar stock bajo
ProductSchema.virtual('isLowStock').get(function() {
  return this.stock <= this.minStock;
});
```

### 4.3. Sale (Ventas/Tickets)
```javascript
const SaleSchema = new mongoose.Schema({
  ticketId: {
    type: String,
    required: true,
    unique: true
  },
  cashierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  items: [{
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    name: {
      type: String,
      required: true
    },
    sku: {
      type: String,
      required: true
    },
    qty: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    }
  }],
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['EFECTIVO', 'DEBITO', 'CREDITO', 'TRANSFERENCIA'],
    required: true
  },
  amountPaid: {
    type: Number,
    min: 0
  },
  change: {
    type: Number,
    default: 0
  },
  date: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Índices para reportes
SaleSchema.index({ date: -1 });
SaleSchema.index({ cashierId: 1 });
SaleSchema.index({ ticketId: 1 });

// Generación de ticketId automático
SaleSchema.pre('save', async function(next) {
  if (!this.ticketId) {
    const count = await mongoose.model('Sale').countDocuments();
    this.ticketId = `TKT-${Date.now()}-${(count + 1).toString().padStart(6, '0')}`;
  }
  next();
});
```

### 4.4. Category (Categorías - Opcional pero recomendado)
```javascript
const CategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    maxlength: 100
  },
  description: String,
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});
```

---

## 5. Requerimientos Funcionales

### 5.1. Módulo de Autenticación

**RF-01: Login**
* **Descripción:** Autenticación de usuarios con email y contraseña
* **Validaciones:**
  - Email en formato válido
  - Contraseña no vacía
  - Usuario debe estar activo (isActive: true)
* **Respuesta Exitosa:** Token JWT válido por 24 horas
* **Comportamiento:**
  - Actualizar campo `lastLogin` del usuario
  - Devolver datos del usuario (sin password)
  - Generar token con payload: `{ userId, email, role }`

**RF-02: Protección de Rutas**
* **Frontend:** Componente PrivateRoute que verifica token en localStorage
* **Backend:** Middleware que valida JWT en header Authorization
* **Redirección:** Si no hay token válido, redirigir a `/login`

**RF-03: Persistencia de Sesión**
* **Mecanismo:** localStorage (key: 'pos_auth_token')
* **Auto-login:** Al abrir la app, verificar token y restaurar sesión
* **Logout:** Limpiar localStorage y redirigir a login

**RF-04: Gestión de Usuarios (Solo Admin)**
* **Acciones:**
  - Crear nuevo usuario (admin o cajero)
  - Listar usuarios
  - Editar usuario (nombre, rol)
  - Desactivar usuario (no eliminar, cambiar isActive)
* **Validación:** Solo usuarios con role='admin' pueden acceder

### 5.2. Módulo de Inventario

**RF-05: Listado de Productos**
* **Vista:** Tabla responsive con columnas:
  - SKU (ancho fijo, texto mono)
  - Nombre (flexible)
  - Categoría (badge con color)
  - Precio (alineado a la derecha, formato CLP)
  - Stock (número con indicador visual)
  - Acciones (editar, desactivar)
* **Indicadores:**
  - Stock crítico (stock <= minStock): texto rojo y icono alert-circle
  - Stock normal: texto verde
  - Stock agotado (stock === 0): texto rojo bold y badge "AGOTADO"
* **Paginación:** 20 productos por página
* **Ordenamiento:** Por defecto por nombre ASC

**RF-06: Búsqueda de Productos**
* **Input:** Barra de búsqueda con icono search
* **Funcionamiento:**
  - Búsqueda en tiempo real (debounce 300ms)
  - Buscar por: nombre (parcial), SKU (exacto)
  - Case-insensitive
* **Resultado:** Actualizar tabla sin recargar página

**RF-07: Filtros**
* **Por Categoría:** Dropdown con todas las categorías
* **Por Estado de Stock:**
  - Todos
  - Stock Crítico (stock <= minStock)
  - Sin Stock (stock === 0)
  - Stock Normal
* **Combinación:** Los filtros deben poder aplicarse simultáneamente

**RF-08: Creación de Producto**
* **Formulario:** Modal con campos:
  - Nombre* (text, max 200 chars)
  - SKU* (text, uppercase automático, único)
  - Categoría* (select o text)
  - Precio* (number, min 0, placeholder "$ 0")
  - Costo* (number, min 0)
  - Stock Inicial* (number, min 0, default 0)
  - Stock Mínimo (number, min 0, default 5)
* **Validaciones:**
  - SKU único (validar en backend)
  - Precio > Costo (warning, no bloqueante)
  - Todos los campos obligatorios completados
* **Acción:** Al guardar, cerrar modal, actualizar tabla y mostrar toast success

**RF-09: Edición de Producto**
* **Acceso:** Botón "Editar" en cada fila de la tabla
* **Formulario:** Mismo modal de creación, pre-rellenado
* **Restricciones:**
  - SKU no editable después de creación (input disabled)
  - No permitir stock negativo
* **Actualización de Stock:** Solo desde POS o ajuste manual dedicado

**RF-10: Ajuste Manual de Stock**
* **Función:** Corregir inventario por auditorías o pérdidas
* **Interfaz:** Botón "Ajustar Stock" abre modal
* **Campos:**
  - Producto (readonly)
  - Stock Actual (readonly)
  - Nuevo Stock* (number input)
  - Motivo (textarea, opcional)
* **Validación:** Nuevo stock >= 0
* **Registro:** Guardar en log de auditoría (futuro)

**RF-11: Desactivación de Producto**
* **Función:** Ocultar productos obsoletos sin eliminar datos
* **Comportamiento:**
  - Cambiar isActive a false
  - No mostrar en POS
  - Sí mostrar en inventario con badge "INACTIVO"
* **Reactivación:** Botón para volver a activar

### 5.3. Módulo POS (Punto de Venta) - Prioridad Alta

**RF-12: Layout de Caja**
* **Distribución:**
  - Panel Izquierdo (65%): Búsqueda y catálogo de productos
  - Panel Derecho (35%): Ticket virtual con items agregados
* **Panel Izquierdo:**
  - Input de búsqueda grande (h-14) con autofocus
  - Grilla de productos (grid 3-4 columnas) o lista
  - Cada producto muestra: nombre, SKU, precio, stock
* **Panel Derecho:**
  - Header: "Venta Actual" + botón limpiar (icon-trash-2)
  - Lista de items agregados (scroll vertical)
  - Cada item: nombre, precio unitario, cantidad (+/-), subtotal
  - Footer: Total grande (text-3xl) y botones de acción

**RF-13: Búsqueda y Selección de Productos**
* **Input de Búsqueda:**
  - Placeholder: "Buscar por nombre o escanear código de barras"
  - Focus permanente (auto re-focus después de agregar producto)
  - Búsqueda instantánea con debounce 200ms
* **Lector de Códigos de Barras:**
  - Detectar entrada rápida (simula teclado)
  - Si hay match exacto de SKU, agregar producto automáticamente
  - Limpiar input después de agregar
  - Mostrar toast: "Producto agregado"
* **Click Manual:**
  - Click en card de producto agrega al ticket
  - Si ya existe, incrementar cantidad

**RF-14: Gestión del Ticket Virtual**
* **Agregar Item:**
  - Agregar producto con qty=1
  - Si ya existe, incrementar qty
  - Calcular subtotal (qty * precio)
* **Modificar Cantidad:**
  - Botones +/- para cada item
  - Qty mínima: 1
  - Qty máxima: stock disponible
  - Actualizar subtotal en tiempo real
* **Eliminar Item:**
  - Botón con icono x en cada item
  - Confirmación no necesaria (acción reversible)
* **Limpiar Todo:**
  - Botón "Limpiar Venta" en header del ticket
  - Confirmación: Modal "¿Cancelar venta actual?" con opciones Sí/No
* **Cálculo Total:**
  - Suma automática de todos los subtotales
  - Mostrar en formato CLP grande
  - Actualizar en tiempo real

**RF-15: Proceso de Pago**
* **Activación:**
  - Botón "Pagar" (grande, verde) al pie del ticket
  - Disabled si ticket está vacío
* **Modal de Pago:**
  - Título: "Finalizar Venta"
  - Total a Pagar (readonly, destacado)
  - Método de Pago* (radio buttons):
    * Efectivo
    * Débito
    * Crédito
    * Transferencia
* **Si selecciona EFECTIVO:**
  - Mostrar campo "Monto Recibido*" (number input)
  - Calcular y mostrar "Vuelto" automáticamente
  - Validación: monto recibido >= total
* **Otros Métodos:**
  - No requieren monto recibido
  - Asumir pago exacto
* **Botones:**
  - "Confirmar Venta" (primario)
  - "Cancelar" (secundario)

**RF-16: Confirmación y Registro de Venta**
* **Validaciones Pre-confirmación:**
  - Verificar stock disponible de cada producto
  - Si algún producto no tiene stock suficiente, bloquear y mostrar error
* **Proceso al Confirmar:**
  1. Crear documento Sale en BD con todos los items
  2. Decrementar stock de cada producto (operación atómica)
  3. Generar ticketId único
  4. Limpiar ticket virtual
  5. Mostrar toast success: "Venta registrada: {ticketId}"
  6. Resetear POS para nueva venta
* **Manejo de Errores:**
  - Si falla la venta, no modificar stock
  - Mostrar error específico al usuario
  - Mantener el ticket intacto para reintentar

**RF-17: Validación de Stock en Tiempo Real**
* **Comportamiento:**
  - Al agregar producto, verificar stock disponible
  - Si stock < qty solicitada, limitar qty al stock disponible
  - Mostrar warning: "Solo quedan X unidades"
  - Si stock = 0, no permitir agregar y mostrar toast error

### 5.4. Módulo Reportes y Dashboard

**RF-18: Dashboard Principal**
* **Acceso:** Ruta `/dashboard` o home después de login
* **Layout:** Grid de cards superiores + tabla inferior
* **Cards de Métricas (Grid 3 columnas):**
  1. **Ventas del Día:**
     - Monto total en CLP (grande)
     - Número de transacciones
     - Comparación vs día anterior (opcional)
  2. **Productos Críticos:**
     - Cantidad de productos con stock <= minStock
     - Link a vista filtrada de inventario
  3. **Usuarios Activos:**
     - Cajeros activos hoy
     - Admin puede ver lista

**RF-19: Historial de Ventas**
* **Vista:** Tabla con columnas:
  - Ticket ID (link a detalle)
  - Fecha y Hora
  - Cajero (nombre)
  - Total (CLP)
  - Método de Pago (badge con icono)
  - Acciones (ver detalle)
* **Filtros:**
  - Rango de fechas (date picker)
  - Cajero (dropdown)
  - Método de pago (dropdown)
* **Paginación:** 50 registros por página
* **Exportación:** Botón "Exportar a CSV" (opcional MVP)

**RF-20: Detalle de Venta**
* **Acceso:** Click en Ticket ID
* **Vista:** Modal o página con:
  - Header: Ticket ID, fecha/hora, cajero
  - Tabla de items: nombre, SKU, qty, precio unit., subtotal
  - Footer: Total
  - Método de pago y vuelto (si aplica)
  - Botón "Imprimir" (futuro) o "Cerrar"

**RF-21: Reportes de Producto**
* **Acceso:** Desde Inventario, botón "Ver Reportes"
* **Métricas:**
  - Productos más vendidos (top 10)
  - Productos con menor rotación
  - Margen de ganancia por producto (precio - costo)
* **Período:** Selector (hoy, semana, mes, personalizado)

---

## 6. Requerimientos No Funcionales

### 6.1. Rendimiento

**RNF-01: Tiempos de Respuesta**
* API Endpoints críticos (búsqueda por SKU, agregar item): < 300ms (P95)
* Carga de lista de productos (20 items): < 500ms
* Registro de venta completa: < 1 segundo
* Carga inicial de la aplicación: < 3 segundos

**RNF-02: Optimización de Base de Datos**
* Índices obligatorios en:
  - `Product.sku` (unique)
  - `Product.name` (text search)
  - `Sale.date` (desc)
  - `Sale.ticketId` (unique)
* Límite de resultados sin paginación: 100 registros
* Uso de agregaciones para reportes complejos

**RNF-03: Optimización Frontend**
* Lazy loading de rutas con React.lazy()
* Debounce en búsquedas (200-300ms)
* Virtualización de listas largas (react-window si > 500 items)
* Caché de peticiones GET con Axios interceptors (5 minutos)

### 6.2. Seguridad

**RNF-04: Autenticación y Autorización**
* Contraseñas hasheadas con bcryptjs (salt rounds: 10)
* Tokens JWT con expiración de 24 horas
* Refresh tokens no requeridos en MVP (re-login manual)
* Validación de rol en cada endpoint protegido (middleware)

**RNF-05: Validación de Datos**
* Validación de entrada en backend (nunca confiar en frontend)
* Sanitización de inputs para prevenir NoSQL injection
* Rate limiting en endpoints de login (máximo 5 intentos por minuto por IP)
* CORS configurado solo para dominios permitidos

**RNF-06: Protección de Información Sensible**
* Variables de entorno para: DB URI, JWT secret, API keys
* No loguear información sensible (passwords, tokens)
* HTTPS obligatorio en producción
* Helmet.js configurado con headers de seguridad

### 6.3. Disponibilidad y Confiabilidad

**RNF-07: Manejo de Conexión**
* Detección de pérdida de conexión a Internet
* Mostrar banner no intrusivo: "Sin conexión - Funcionalidad limitada"
* Deshabilitar botones de acciones críticas (Pagar, Guardar)
* Permitir navegación de solo lectura (ver inventario, historial local)

**RNF-08: Manejo de Errores**
* Try-catch en todas las funciones async
* Mensajes de error claros y accionables para el usuario
* Log de errores en servidor (archivo o servicio externo)
* Códigos de estado HTTP apropiados:
  - 200: Success
  - 201: Created
  - 400: Bad Request
  - 401: Unauthorized
  - 403: Forbidden
  - 404: Not Found
  - 500: Internal Server Error

**RNF-09: Respaldo de Datos**
* MongoDB Atlas configurado con backups automáticos (nativo)
* Exportación manual de datos a JSON/CSV (admin)
* Política de retención: mínimo 30 días de historial

### 6.4. Usabilidad

**RNF-10: Accesibilidad**
* Navegación completa con teclado (tab order lógico)
* Atajos de teclado en POS:
  - F2: Focus en búsqueda
  - Enter: Agregar producto
  - F4: Pagar
  - Esc: Cancelar/Cerrar modal
* Focus visible con ring azul
* Labels asociados a inputs (htmlFor)

**RNF-11: Responsividad**
* Desktop first (pantalla mínima recomendada: 1366x768)
* Tablet compatible (iPad horizontal)
* Móvil: solo vista de inventario/reportes (POS no optimizado)

**RNF-12: Experiencia de Usuario**
* Feedback inmediato en todas las acciones (< 100ms visual)
* Loading states en operaciones > 300ms
* Confirmaciones solo para acciones destructivas
* Navegación breadcrumb cuando aplique
* Estados vacíos con ilustraciones simples y CTA

### 6.5. Mantenibilidad

**RNF-13: Código Limpio**
* Linting: ESLint con configuración Airbnb (adaptada)
* Formateo: Prettier con reglas consistentes
* Convención de nombres:
  - Variables: camelCase
  - Componentes: PascalCase
  - Constantes: UPPER_SNAKE_CASE
  - Archivos: kebab-case.js
* Máximo 200 líneas por archivo (componentes)

**RNF-14: Documentación**
* README.md con instrucciones de instalación y ejecución
* JSDoc en funciones complejas
* Comentarios solo para lógica no obvia
* Documentación de API con Postman Collection o Swagger

**RNF-15: Testing (Opcional MVP, Recomendado)**
* Tests unitarios: Jest para lógica de negocio backend
* Tests de integración: Supertest para endpoints
* Tests de componentes: React Testing Library (críticos)
* Cobertura mínima deseada: 60%

### 6.6. Escalabilidad

**RNF-16: Límites Iniciales**
* Máximo productos: 10,000 (suficiente para PYME)
* Máximo ventas por día: 1,000
* Usuarios concurrentes: 10 (Electron + acceso web limitado)

**RNF-17: Preparación para Crecimiento**
* Arquitectura permite agregar caché (Redis) sin refactor mayor
* Endpoints paginados desde inicio
* Base de datos puede escalar a cluster compartido (M10+)

---

## 7. API REST - Especificación de Endpoints

### 7.1. Autenticación

```
POST /api/auth/login
Body: { email, password }
Response: { token, user: { id, name, email, role } }

POST /api/auth/register (Solo Admin)
Headers: { Authorization: Bearer {token} }
Body: { name, email, password, role }
Response: { message, userId }

GET /api/auth/verify
Headers: { Authorization: Bearer {token} }
Response: { valid: true, user }
```

### 7.2. Productos

```
GET /api/products
Query: ?page=1&limit=20&search=&category=&lowStock=
Response: { products: [], total, page, pages }

GET /api/products/:id
Response: { product }

POST /api/products
Headers: { Authorization: Bearer {token} }
Body: { name, sku, category, price, cost, stock, minStock }
Response: { message, product }

PUT /api/products/:id
Headers: { Authorization: Bearer {token} }
Body: { name, category, price, cost, stock, minStock }
Response: { message, product }

PATCH /api/products/:id/stock
Headers: { Authorization: Bearer {token} }
Body: { newStock, reason }
Response: { message, product }

DELETE /api/products/:id (Soft delete)
Headers: { Authorization: Bearer {token} }
Response: { message }
```

### 7.3. Categorías

```
GET /api/categories
Response: { categories: [] }

POST /api/categories (Solo Admin)
Headers: { Authorization: Bearer {token} }
Body: { name, description }
Response: { message, category }
```

### 7.4. Ventas

```
POST /api/sales
Headers: { Authorization: Bearer {token} }
Body: {
  items: [{ productId, qty }],
  paymentMethod,
  amountPaid?
}
Response: { message, sale }

GET /api/sales
Query: ?page=1&limit=50&startDate=&endDate=&cashierId=&paymentMethod=
Response: { sales: [], total, page, pages }

GET /api/sales/:id
Response: { sale }

GET /api/sales/ticket/:ticketId
Response: { sale }
```

### 7.5. Reportes

```
GET /api/reports/dashboard
Query: ?date=YYYY-MM-DD (default: today)
Response: {
  todaySales: { amount, count },
  lowStockProducts: count,
  topProducts: []
}

GET /api/reports/products/top-selling
Query: ?startDate=&endDate=&limit=10
Response: { products: [{ productId, name, totalSold, revenue }] }

GET /api/reports/sales/by-method
Query: ?startDate=&endDate=
Response: { byMethod: { EFECTIVO: x, DEBITO: y, ... } }
```

### 7.6. Usuarios (Solo Admin)

```
GET /api/users
Headers: { Authorization: Bearer {token} }
Response: { users: [] }

PATCH /api/users/:id/deactivate
Headers: { Authorization: Bearer {token} }
Response: { message }
```

---

## 8. Estructura de Proyecto

```
/pos-sistema-chile
│
├── /backend
│   ├── /config
│   │   └── db.js               # Conexión MongoDB
│   ├── /controllers
│   │   ├── authController.js
│   │   ├── productController.js
│   │   ├── saleController.js
│   │   ├── categoryController.js
│   │   └── reportController.js
│   ├── /middleware
│   │   ├── auth.js             # Verificación JWT
│   │   ├── errorHandler.js     # Error global handler
│   │   └── validateRole.js     # Validación de roles
│   ├── /models
│   │   ├── User.js
│   │   ├── Product.js
│   │   ├── Sale.js
│   │   └── Category.js
│   ├── /routes
│   │   ├── auth.js
│   │   ├── products.js
│   │   ├── sales.js
│   │   ├── categories.js
│   │   └── reports.js
│   ├── /utils
│   │   └── generateToken.js
│   ├── server.js               # Entry point
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── .gitignore
│
├── /frontend
│   ├── /electron
│   │   ├── main.js             # Electron main process
│   │   └── preload.js          # Preload script (seguridad)
│   ├── /src
│   │   ├── /api
│   │   │   └── axios.js        # Configuración base Axios
│   │   ├── /components
│   │   │   ├── /common
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Input.jsx
│   │   │   │   ├── Modal.jsx
│   │   │   │   ├── Table.jsx
│   │   │   │   └── Card.jsx
│   │   │   ├── /layout
│   │   │   │   ├── Navbar.jsx
│   │   │   │   ├── Sidebar.jsx
│   │   │   │   └── Layout.jsx
│   │   │   └── /products
│   │   │       ├── ProductCard.jsx
│   │   │       ├── ProductForm.jsx
│   │   │       └── ProductTable.jsx
│   │   ├── /pages
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Inventory.jsx
│   │   │   ├── POS.jsx
│   │   │   ├── Sales.jsx
│   │   │   └── Reports.jsx
│   │   ├── /store
│   │   │   ├── authStore.js    # Zustand: autenticación
│   │   │   ├── cartStore.js    # Zustand: carrito POS
│   │   │   └── productStore.js # Zustand: productos
│   │   ├── /utils
│   │   │   ├── formatters.js   # formatCLP, formatDate
│   │   │   └── constants.js    # Constantes globales
│   │   ├── /hooks
│   │   │   └── useAuth.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── /public
│   ├── index.html
│   ├── package.json
│   ├── electron-builder.json   # Configuración empaquetado
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── .gitignore
│
├── README.md
├── .gitignore (raíz)
└── package.json (workspace root, opcional)
```

---

## 9. Guía de Implementación Paso a Paso

### 9.1. Preparación del Entorno (Día 0)

1. **Instalar Herramientas:**
   ```bash
   node --version  # Verificar Node.js v18+
   npm --version
   ```

2. **Crear Cuenta MongoDB Atlas:**
   - Registrarse en mongodb.com/cloud/atlas
   - Crear cluster gratuito M0 (región: São Paulo)
   - Crear usuario de BD y whitelist IP (0.0.0.0/0 para desarrollo)
   - Copiar connection string

3. **Clonar o Inicializar Repositorio:**
   ```bash
   mkdir pos-sistema-chile
   cd pos-sistema-chile
   git init
   ```

### 9.2. Desarrollo Backend (Días 1-3)

**Día 1: Setup y Modelos**

```bash
mkdir backend
cd backend
npm init -y
npm install express mongoose cors dotenv bcryptjs jsonwebtoken helmet morgan
npm install -D nodemon
```

4. Crear `.env`:
```env
PORT=5000
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/posdb
JWT_SECRET=tu_secreto_super_seguro_cambiar_en_produccion
NODE_ENV=development
```

5. Crear `server.js` básico con Express
6. Conectar MongoDB en `config/db.js`
7. Definir modelos en `/models` (User, Product, Sale)
8. Testear conexión: `npm run dev`

**Día 2: Autenticación y Productos**

9. Crear `/routes/auth.js` con POST login y register
10. Crear `/controllers/authController.js` con lógica de bcrypt y JWT
11. Crear middleware `/middleware/auth.js` para verificar token
12. Crear CRUD completo de productos en `/routes/products.js`
13. Testear con Postman o Thunder Client

**Día 3: Ventas y Reportes**

14. Crear `/routes/sales.js` con POST crear venta
15. Implementar lógica de decremento de stock atómico
16. Crear endpoints de reportes básicos (dashboard, historial)
17. Agregar middleware de manejo de errores global
18. Documentar endpoints en README o Postman

### 9.3. Desarrollo Frontend (Días 4-7)

**Día 4: Setup y Login**

```bash
cd ../
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install tailwindcss postcss autoprefixer axios zustand lucide-react react-hot-toast react-router-dom
npx tailwindcss init -p
```

19. Configurar Tailwind en `tailwind.config.js`
20. Crear store de autenticación con Zustand
21. Crear página Login con formulario
22. Implementar llamada a API y manejo de token
23. Crear componente PrivateRoute

**Día 5: Inventario**

24. Crear página Inventory con tabla de productos
25. Implementar búsqueda y filtros
26. Crear modal ProductForm para agregar/editar
27. Conectar con endpoints de productos
28. Agregar notificaciones con react-hot-toast

**Día 6-7: Punto de Venta**

29. Crear página POS con layout de 2 columnas
30. Implementar búsqueda de productos con debounce
31. Crear store del carrito con Zustand (add, remove, clear)
32. Implementar lógica de cálculo de total
33. Crear modal de pago con métodos y cálculo de vuelto
34. Conectar con endpoint POST /api/sales
35. Testear flujo completo de venta

**Día 7: Dashboard y Reportes**

36. Crear página Dashboard con cards de métricas
37. Conectar con endpoints de reportes
38. Crear página Sales con historial y filtros
39. Pulir estilos y responsividad

### 9.4. Integración con Electron (Día 8)

```bash
npm install -D electron electron-builder concurrently
```

40. Crear `/electron/main.js` con ventana principal
41. Configurar `package.json` con scripts de Electron
42. Testear en modo desarrollo: `npm run electron:dev`
43. Configurar `electron-builder.json` para empaquetado
44. Generar instalador: `npm run electron:build`

### 9.5. Testing y QA (Día 9)

45. Testear todos los flujos principales:
    - Login/Logout
    - CRUD de productos
    - Venta completa con descuento de stock
    - Validaciones de stock insuficiente
    - Reportes
46. Probar en máquina limpia (sin Node.js, como usuario final)
47. Corregir bugs encontrados

### 9.6. Despliegue (Día 10)

**Backend:**
48. Crear cuenta en Render.com o Railway.app
49. Conectar repositorio Git
50. Configurar variables de entorno
51. Deploy automático

**Frontend Web:**
52. Crear cuenta en Vercel.com
53. Conectar repositorio
54. Configurar build command: `npm run build`
55. Deploy automático

**Electron:**
56. Distribuir instalador (.exe, .dmg, .AppImage)
57. Considerar auto-update (electron-updater)

---

## 10. Configuraciones Específicas

### 10.1. Tailwind Config Completo

```javascript
// tailwind.config.js
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2563eb',
          hover: '#1d4ed8',
        },
        danger: {
          DEFAULT: '#dc2626',
          hover: '#b91c1c',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
```

### 10.2. Vite Config para Electron

```javascript
// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',  // Importante para Electron
  server: {
    port: 5173,
  },
  build: {
    outDir: 'dist',
  },
})
```

### 10.3. Electron Main.js Template

```javascript
const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Desarrollo: cargar Vite dev server
  if (process.env.NODE_ENV === 'development') {
    win.loadURL('http://localhost:5173');
    win.webContents.openDevTools();
  } else {
    // Producción: cargar build
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
```

### 10.4. Package.json Scripts Recomendados

**Backend:**
```json
{
  "scripts": {
    "dev": "nodemon server.js",
    "start": "node server.js"
  }
}
```

**Frontend:**
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "electron:dev": "concurrently \"npm run dev\" \"wait-on http://localhost:5173 && electron electron/main.js\"",
    "electron:build": "npm run build && electron-builder"
  }
}
```

---

## 11. Checklist de Entrega

### 11.1. Backend ✓
- [ ] API REST funcional con todos los endpoints
- [ ] Autenticación JWT implementada
- [ ] Modelos de BD validados
- [ ] Middleware de errores funcionando
- [ ] Variables de entorno configuradas
- [ ] Logs con Morgan activos
- [ ] Conexión a MongoDB Atlas estable
- [ ] Validaciones de entrada en todos los endpoints

### 11.2. Frontend ✓
- [ ] Login/Logout funcional
- [ ] Rutas protegidas implementadas
- [ ] Inventario completo (CRUD + búsqueda)
- [ ] POS funcional con carrito
- [ ] Lectura de código de barras simulada
- [ ] Modal de pago con cálculo de vuelto
- [ ] Dashboard con métricas
- [ ] Historial de ventas con filtros
- [ ] Notificaciones toast en todas las acciones
- [ ] Estados de carga visibles
- [ ] Diseño responsive (desktop/tablet)
- [ ] Sin emojis, solo iconos Lucide

### 11.3. Electron ✓
- [ ] Aplicación se abre correctamente
- [ ] Conexión a API remota funciona
- [ ] Ventana con tamaño mínimo adecuado
- [ ] Instalador generado (.exe/.dmg)
- [ ] Ícono de la aplicación personalizado

### 11.4. Documentación ✓
- [ ] README.md con instrucciones de instalación
- [ ] Endpoints documentados (Postman o Swagger)
- [ ] Variables de entorno de ejemplo (.env.example)
- [ ] Guía de usuario básica (opcional)

---

## 12. Mejoras Futuras (Post-MVP)

### 12.1. Funcionalidades
* Impresión de tickets térmicos (vía librería node-thermal-printer)
* Múltiples cajas/terminales sincronizadas
* Sistema de descuentos y promociones
* Gestión de clientes y fidelización
* Reportes exportables a Excel/PDF
* Gráficos de ventas (Chart.js o Recharts)
* Modo offline con sincronización posterior (IndexedDB)
* Notificaciones push de stock crítico
* Integración con Mercado Pago/Flow para pagos online

### 12.2. Técnicas
* Dark mode con toggle persistente
* Tests unitarios y de integración (Jest + React Testing Library)
* CI/CD con GitHub Actions
* Caché de Redis para consultas frecuentes
* WebSockets para sincronización en tiempo real entre terminales
* Logs centralizados (Winston + servicio externo)
* Monitoreo de performance (Sentry o similar)
* Auto-actualización de la app Electron (electron-updater)
* Optimización de imágenes de productos (Sharp)
* PWA para acceso móvil offline

### 12.3. Integraciones
* API de correos (Nodemailer) para reportes automáticos
* Webhooks para notificaciones externas
* Integración con contabilidad (Buk, Defontana)
* API de tipo de cambio para ventas en USD/EUR
* Servicios de backup automático en la nube
* Sistema de auditoría completo con logs inmutables

---

## 13. Glosario de Términos

| Término | Definición |
|---------|------------|
| **POS** | Point of Sale (Punto de Venta), sistema de caja registradora |
| **SKU** | Stock Keeping Unit, código único de producto |
| **CLP** | Peso Chileno, moneda oficial de Chile |
| **IVA** | Impuesto al Valor Agregado (19% en Chile) |
| **JWT** | JSON Web Token, estándar de autenticación |
| **CRUD** | Create, Read, Update, Delete (operaciones básicas) |
| **Ticket** | Comprobante de venta, boleta |
| **Stock Crítico** | Producto con inventario <= stock mínimo |
| **Cajero** | Usuario con rol de operación de caja |
| **Admin** | Usuario con permisos totales del sistema |
| **MVP** | Minimum Viable Product, versión mínima funcional |

---

## 14. Contacto y Soporte

### 14.1. Información del Proyecto
* **Versión Inicial:** 1.0.0
* **Fecha de Especificación:** Enero 2026
* **Mercado Objetivo:** PYMES en Chile
* **Licencia:** Propietaria

### 14.2. Stack de Soporte (Recomendado)
* **Documentación:** Mantener este archivo actualizado en el repositorio
* **Issues:** Usar GitHub Issues para reportar bugs
* **Comunicación:** Slack o Discord para equipo de desarrollo
* **Base de Conocimiento:** Wiki del repositorio para guías de usuario

---

## 15. Notas Finales para Desarrolladores

### 15.1. Principios de Desarrollo
1. **Simplicidad primero:** No sobre-ingenierar soluciones
2. **Convención sobre configuración:** Seguir estándares establecidos
3. **Fail fast:** Validar temprano, fallar rápido con mensajes claros
4. **No premature optimization:** Optimizar solo cuando hay métricas que lo justifiquen
5. **User first:** Priorizar experiencia de usuario sobre preferencias técnicas

### 15.2. Comandos Rápidos de Referencia

**Backend (desarrollo):**
```bash
cd backend
npm run dev
# Server en http://localhost:5000
```

**Frontend (desarrollo):**
```bash
cd frontend
npm run dev
# App en http://localhost:5173
```

**Electron (desarrollo):**
```bash
cd frontend
npm run electron:dev
# Abre ventana de Electron + DevTools
```

**Build de producción:**
```bash
# Backend: deploy directo a Render/Railway
# Frontend web:
cd frontend && npm run build

# Desktop:
cd frontend && npm run electron:build
# Genera instaladores en /dist
```

### 15.3. Variables de Entorno Críticas

**Backend (.env):**
```env
PORT=5000
MONGO_URI=mongodb+srv://...
JWT_SECRET=cambiar_en_produccion_minimo_32_caracteres
NODE_ENV=production
CORS_ORIGIN=https://tu-frontend.vercel.app
```

**Frontend (.env):**
```env
VITE_API_URL=https://tu-backend.onrender.com/api
```

### 15.4. Troubleshooting Común

**Problema:** "Cannot connect to MongoDB"
* **Solución:** Verificar IP whitelist en Atlas (debe incluir 0.0.0.0/0 o IP específica)

**Problema:** "CORS error" en frontend
* **Solución:** Configurar CORS en backend para permitir origen del frontend

**Problema:** Electron no abre en desarrollo
* **Solución:** Verificar que Vite dev server esté corriendo en puerto 5173

**Problema:** Stock negativo después de venta
* **Solución:** Implementar transacciones o validación pre-venta de stock disponible

**Problema:** Token expirado constantemente
* **Solución:** Aumentar expiración de JWT o implementar refresh tokens

---

## 16. Conclusión

Este documento especifica un sistema POS e Inventario completo, moderno y optimizado para el mercado chileno. La implementación siguiendo estas especificaciones debe resultar en:

✅ **Aplicación de escritorio** rápida y estable via Electron  
✅ **Interfaz web** accesible desde cualquier navegador  
✅ **Base de datos en la nube** con MongoDB Atlas gratuito  
✅ **Operación offline-aware** con avisos claros  
✅ **Diseño minimalista** sin elementos innecesarios  
✅ **Localización chilena** completa (CLP, IVA, fecha)  
✅ **Código mantenible** y escalable  

**Tiempo estimado de desarrollo:** 10-15 días para MVP completo con un desarrollador full-stack experimentado o IA con capacidad de codificación.

**Próximos pasos:** Seguir la guía de implementación (Sección 9) comenzando por el setup del backend y avanzar secuencialmente hasta el despliegue.

---

**FIN DEL DOCUMENTO**

*Última actualización: Enero 2026*  
*Versión: 1.0.0*
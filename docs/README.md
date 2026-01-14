# POS Sistema Chile - Sistema de Punto de Venta e Inventario

Sistema completo de Punto de Venta (POS) y Gestión de Inventario optimizado para PYMES en Chile. Aplicación de escritorio mediante Electron y accesible vía web.

## 📋 Características Principales

- ✅ **Gestión completa de inventario** (CRUD con búsqueda y filtros)
- ✅ **Punto de venta** con soporte para lectura de códigos de barras
- ✅ **Control de stock en tiempo real** con decrementos atómicos
- ✅ **Múltiples métodos de pago** (Efectivo, Débito, Crédito, Transferencia)
- ✅ **Reportes y dashboard** con métricas de ventas
- ✅ **Sistema de usuarios** con roles (Admin/Cajero)
- ✅ **Localización chilena** (CLP, IVA 19%, formato DD/MM/YYYY)
- ✅ **Interfaz minimalista** con TailwindCSS

## 🛠️ Stack Tecnológico

### Backend
- Node.js v18+
- Express.js v4.18+
- MongoDB Atlas (Base de datos en la nube)
- JWT para autenticación
- Bcryptjs para encriptación

### Frontend
- React 18+ (Vite)
- TailwindCSS v3.x
- Zustand (gestión de estado)
- React Router DOM v6
- Axios para peticiones HTTP
- Lucide React (iconografía)
- React Hot Toast (notificaciones)

### Desktop
- Electron.js v28+
- Electron Builder (empaquetado)

## 📦 Instalación

### Prerrequisitos

- Node.js v18 o superior
- npm o yarn
- Cuenta en MongoDB Atlas (gratuita)

### 1. Clonar el Repositorio

```bash
git clone <url-del-repositorio>
cd inventarioycaja
```

### 2. Configurar Backend

```bash
cd backend
npm install
```

Crear archivo `.env` en la carpeta `backend`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/posdb
JWT_SECRET=tu_secreto_super_seguro_cambiar_en_produccion_minimo_32_caracteres
NODE_ENV=development
```

**MongoDB Local:** Asegúrate de tener MongoDB Community Server instalado y corriendo en tu máquina.

#### Crear Usuario Administrador Inicial

Una vez que el backend esté corriendo, usa esta petición para crear el primer usuario admin:

```bash
# Primero inicia el servidor
npm run dev

# En otra terminal, crea el usuario admin (solo la primera vez)
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin",
    "email": "admin@pos.com",
    "password": "admin123",
    "role": "admin"
  }'
```

**Nota:** Este endpoint normalmente requiere autenticación, pero puedes comentar temporalmente el middleware `protect` en `routes/auth.js` para crear el primer usuario.

### 3. Configurar Frontend

```bash
cd ../frontend
npm install
```

Crear archivo `.env` en la carpeta `frontend`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Iniciar la Aplicación

#### Modo Desarrollo (Web)

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

La aplicación web estará disponible en: `http://localhost:5173`

#### Modo Desarrollo (Electron)

Con el backend corriendo, en otra terminal:

```bash
cd frontend
npm run electron:dev
```

## 🚀 Uso de la Aplicación

### 1. Iniciar Sesión

Accede con las credenciales del usuario admin creado:
- **Email:** admin@pos.com
- **Contraseña:** admin123

### 2. Crear Categorías

Antes de agregar productos, crea algunas categorías:

```bash
# Usar Postman o Thunder Client
POST http://localhost:5000/api/categories
Authorization: Bearer <tu_token>
Content-Type: application/json

{
  "name": "Abarrotes",
  "description": "Productos de consumo diario"
}
```

### 3. Agregar Productos

Ve a la sección **Inventario** y haz clic en "Nuevo Producto":
- Completa todos los campos obligatorios
- El SKU debe ser único
- Los precios deben incluir IVA (se calculan automáticamente)

### 4. Realizar Ventas

Ve a **Punto de Venta**:
- Busca productos por nombre o escanea código de barras (SKU)
- Agrega productos al carrito
- Ajusta cantidades según necesites
- Haz clic en "Pagar" y selecciona el método de pago
- Si es efectivo, ingresa el monto recibido y verás el vuelto automáticamente

### 5. Ver Reportes

En el **Dashboard** verás:
- Ventas del día
- Productos con stock crítico
- Top 5 productos más vendidos

En **Historial de Ventas**:
- Filtra por rango de fechas
- Ve detalles de cada transacción
- Resumen de totales

## 🏗️ Estructura del Proyecto

```
inventarioycaja/
├── backend/
│   ├── config/          # Configuración de BD
│   ├── controllers/     # Lógica de negocio
│   ├── middleware/      # Auth, validaciones, errores
│   ├── models/          # Modelos Mongoose
│   ├── routes/          # Rutas de la API
│   ├── utils/           # Utilidades (JWT, etc.)
│   ├── server.js        # Punto de entrada
│   └── package.json
│
├── frontend/
│   ├── electron/        # Configuración Electron
│   ├── public/          # Archivos estáticos
│   ├── src/
│   │   ├── api/         # Configuración Axios
│   │   ├── components/  # Componentes React
│   │   │   ├── common/  # Botones, inputs, modales
│   │   │   └── layout/  # Navbar, sidebar, layout
│   │   ├── pages/       # Páginas principales
│   │   ├── store/       # Stores Zustand
│   │   ├── utils/       # Formatters y constantes
│   │   ├── App.jsx      # Componente raíz
│   │   └── main.jsx     # Punto de entrada
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
└── README.md
```

## 📡 API Endpoints

### Autenticación
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/register` - Registrar usuario (solo admin)
- `GET /api/auth/verify` - Verificar token

### Productos
- `GET /api/products` - Listar productos (con filtros)
- `GET /api/products/:id` - Obtener producto por ID
- `GET /api/products/sku/:sku` - Buscar por SKU
- `POST /api/products` - Crear producto
- `PUT /api/products/:id` - Actualizar producto
- `PATCH /api/products/:id/stock` - Ajustar stock
- `DELETE /api/products/:id` - Desactivar producto

### Ventas
- `POST /api/sales` - Crear venta
- `GET /api/sales` - Listar ventas (con filtros)
- `GET /api/sales/:id` - Obtener venta por ID
- `GET /api/sales/ticket/:ticketId` - Buscar por ticket

### Reportes
- `GET /api/reports/dashboard` - Métricas del dashboard
- `GET /api/reports/products/top-selling` - Productos más vendidos
- `GET /api/reports/sales/by-method` - Ventas por método de pago

### Categorías
- `GET /api/categories` - Listar categorías
- `POST /api/categories` - Crear categoría (solo admin)

## 🔐 Roles y Permisos

### Admin
- Todas las funciones del cajero
- Crear y gestionar usuarios
- Crear categorías
- Acceso completo a reportes

### Cajero
- Realizar ventas (POS)
- Ver y buscar productos
- Ver historial de ventas propias
- Ver dashboard básico

## 💰 Formato de Moneda (CLP)

- Todos los precios se manejan **sin decimales** (pesos chilenos)
- Formato de visualización: `$ 1.500` (separador de miles con punto)
- IVA del 19% incluido en los precios
- Cálculo interno: `Neto = Bruto / 1.19`

## 🐛 Solución de Problemas

### Error: "Cannot connect to MongoDB"
**Solución:** Verifica que:
1. Tu connection string es correcta
2. Tu IP está en la whitelist de MongoDB Atlas
3. El usuario tiene permisos de lectura/escritura

### Error: "CORS error" en frontend
**Solución:** Verifica que el backend permite el origen del frontend en `server.js`

### Error: Stock negativo
**Solución:** El sistema previene esto automáticamente. Verifica que no haya ventas simultáneas.

### Electron no abre
**Solución:** Asegúrate de que:
1. Vite dev server está corriendo en el puerto 5173
2. Instalaste las dependencias de Electron: `npm install -D electron electron-builder concurrently cross-env wait-on`

## 📝 Notas de Desarrollo

### Crear Build de Producción

**Frontend Web:**
```bash
cd frontend
npm run build
```

**Electron (Desktop):**
```bash
cd frontend
npm run electron:build
```

Esto generará los instaladores en `frontend/dist-electron/`

### Variables de Entorno en Producción

**Backend:**
- Usa un JWT_SECRET fuerte y aleatorio
- Configura NODE_ENV=production
- Usa HTTPS en producción

**Frontend:**
- Cambia VITE_API_URL a la URL de producción de tu API

## 🎯 Roadmap Futuro

- [ ] Impresión de tickets térmicos
- [ ] Múltiples cajas sincronizadas
- [ ] Sistema de descuentos y promociones
- [ ] Facturación electrónica (SII Chile)
- [ ] Modo offline con sincronización
- [ ] Reportes exportables a Excel/PDF
- [ ] Dark mode
- [ ] App móvil (React Native)

## 📄 Licencia

Este proyecto es propietario. Todos los derechos reservados.

## 👨‍💻 Soporte

Para reportar problemas o solicitar características:
- Crea un issue en el repositorio
- Contacta al equipo de desarrollo

---

**Versión:** 1.0.0  
**Fecha:** Enero 2026  
**Desarrollado para:** PYMES en Chile

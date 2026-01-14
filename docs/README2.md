# 🏪 Sistema POS e Inventario - Chile

Sistema completo de Punto de Venta (POS) y Gestión de Inventario optimizado para PYMES en Chile. Aplicación web moderna con soporte para desktop mediante Electron.

[![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3.x-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)

> 📚 **Documentación Completa:** [QUICKSTART.md](QUICKSTART.md) | [TESTING.md](TESTING.md) | [DEPLOYMENT.md](DEPLOYMENT.md) | [STATUS.md](STATUS.md)

---

## 📋 Características Principales

### ✅ Funcionalidades Implementadas

- **🛒 Punto de Venta (POS)**
  - Interfaz rápida optimizada para cajeros
  - Soporte para códigos de barras
  - Múltiples métodos de pago (Efectivo, Débito, Crédito, Transferencia)
  - Cálculo automático de vuelto
  - Descuentos generales (por monto o porcentaje)
  - Atajos de teclado (F2: Búsqueda, F4: Pagar, Esc: Cancelar)
  - Validación de stock en tiempo real

- **📦 Gestión de Inventario**
  - CRUD completo de productos
  - Búsqueda en tiempo real (debounce 300ms)
  - Filtros por categoría y estado de stock
  - Indicadores visuales de stock crítico
  - Ajuste manual de stock
  - Soft-delete (desactivación sin eliminar)
  - Notificaciones de stock bajo

- **📊 Reportes y Dashboard**
  - Ventas del día con gráficos
  - Top 10 productos más vendidos
  - Productos con menor rotación
  - Análisis de márgenes de ganancia (Top 20)
  - Exportación de ventas a CSV
  - Filtros por fecha personalizables

- **💰 Gestión Financiera**
  - Apertura y cierre de caja
  - Control de gastos operacionales
  - Registro de compras a proveedores
  - Sistema de devoluciones

- **👥 Sistema de Usuarios**
  - Roles: Admin y Cajero
  - Permisos por panel (configurable)
  - Autenticación JWT (24 horas)
  - Sesión persistente

- **⚙️ Configuración**
  - Business Settings (nombre, RUT, IVA)
  - Sidebar ordenable vía drag & drop
  - Gestión de usuarios (solo admin)
  - Gestión de proveedores

### 🚀 Optimizaciones Recientes

- ⚡ **Lazy loading** de rutas (carga ~70% más rápida)
- 🔴 **Detección offline/online** con banner no intrusivo
- ⌨️ **Atajos de teclado** en POS
- 📥 **Exportación CSV** de ventas
- 💹 **Reportes de rentabilidad** por producto

---

## 🛠️ Stack Tecnológico

### Backend
- **Runtime:** Node.js v18+
- **Framework:** Express.js v4.18+
- **Base de Datos:** MongoDB Atlas (Mongoose ODM)
- **Autenticación:** JWT + Bcryptjs
- **Logging:** Morgan
- **Seguridad:** Helmet, CORS

### Frontend
- **Core:** React 18+ (Vite)
- **Estilos:** TailwindCSS v3.x
- **Estado Global:** Zustand
- **Routing:** React Router DOM v6
- **HTTP Client:** Axios
- **Iconos:** Lucide React (sin emojis)
- **Notificaciones:** React Hot Toast
- **Gráficos:** Recharts

### Desktop
- **Wrapper:** Electron.js v28+
- **Builder:** Electron Builder

---

## 📦 Instalación y Configuración

### Prerrequisitos

```bash
# Verificar versiones
node --version  # v18 o superior
npm --version   # v9 o superior
```

Además necesitas:
- Cuenta en [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (gratuita)
- Git instalado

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

**Crear archivo `.env` basado en `.env.example`:**

```bash
cp .env.example .env
```

**Editar `backend/.env`:**

```env
PORT=5000
MONGO_URI=mongodb+srv://usuario:password@cluster.mongodb.net/posdb?retryWrites=true&w=majority
JWT_SECRET=cambiar_por_secreto_aleatorio_de_32_caracteres_minimo
NODE_ENV=development
```

> **💡 Tip:** Generar JWT_SECRET seguro:
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

**Iniciar servidor backend:**

```bash
npm run dev
# Servidor corriendo en http://localhost:5000
```

### 3. Configurar Frontend

```bash
cd ../frontend
npm install
```

**Crear archivo `.env` basado en `.env.example`:**

```bash
cp .env.example .env
```

**Editar `frontend/.env`:**

```env
VITE_API_URL=http://localhost:5000/api
```

**Iniciar aplicación frontend:**

```bash
npm run dev
# Aplicación corriendo en http://localhost:5173
```

### 4. Acceder a la Aplicación

Abre tu navegador en: **http://localhost:5173**

**Credenciales iniciales** (debes crear un usuario admin manualmente en MongoDB o vía POST a `/api/auth/register`):

```json
{
  "email": "admin@pos.com",
  "password": "admin123",
  "name": "Administrador",
  "fullName": "Administrador Principal",
  "role": "admin"
}
```

---

## 📁 Estructura del Proyecto

```
inventarioycaja/
├── backend/                    # API REST
│   ├── config/                # Configuración (DB)
│   ├── controllers/           # Lógica de negocio
│   ├── middleware/            # Auth, errores, upload
│   ├── models/                # Esquemas Mongoose
│   ├── routes/                # Rutas de la API
│   ├── utils/                 # Utilidades (JWT)
│   ├── server.js              # Entry point
│   ├── .env.example           # Variables de entorno template
│   └── package.json
│
├── frontend/                   # Aplicación React
│   ├── electron/              # Configuración Electron
│   │   └── main.js
│   ├── src/
│   │   ├── api/               # Configuración Axios
│   │   ├── components/        # Componentes reutilizables
│   │   │   ├── common/        # Button, Modal, Input, etc.
│   │   │   └── layout/        # Navbar, Sidebar, Layout
│   │   ├── hooks/             # Custom hooks
│   │   │   └── useOnlineStatus.js
│   │   ├── pages/             # Páginas principales
│   │   │   ├── Dashboard.jsx
│   │   │   ├── POS.jsx
│   │   │   ├── Inventory.jsx
│   │   │   ├── Sales.jsx
│   │   │   ├── Reports.jsx
│   │   │   └── Settings.jsx
│   │   ├── store/             # Zustand stores
│   │   │   ├── authStore.js
│   │   │   ├── cartStore.js
│   │   │   └── uiStore.js
│   │   ├── utils/             # Formatters, constants
│   │   ├── App.jsx            # App principal con rutas
│   │   └── main.jsx           # Entry point
│   ├── .env.example           # Variables de entorno template
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
│
├── docs/                      # Documentación
│   └── documentacion.md       # Especificación técnica completa
│
└── README.md                  # Este archivo
```

---

## 🚀 Scripts Disponibles

### Backend

```bash
npm run dev      # Desarrollo con nodemon (hot-reload)
npm start        # Producción
```

### Frontend

```bash
npm run dev      # Desarrollo con Vite
npm run build    # Build para producción
npm run preview  # Preview del build
```

### Electron (Desktop)

```bash
# Desarrollo
npm run electron:dev

# Build (generar instaladores)
npm run electron:build
```

---

## 🔑 Variables de Entorno

### Backend (`backend/.env`)

| Variable | Descripción | Ejemplo |
|----------|-------------|---------|
| `PORT` | Puerto del servidor | `5000` |
| `MONGO_URI` | URI de MongoDB Atlas | `mongodb+srv://...` |
| `JWT_SECRET` | Secreto para JWT (32+ chars) | `abc123...` |
| `NODE_ENV` | Entorno de ejecución | `development` o `production` |
| `CORS_ORIGIN` | Origen permitido (prod) | `https://tu-app.com` |

### Frontend (`frontend/.env`)

| Variable | Descripción | Ejemplo |
|----------|-------------|---------|
| `VITE_API_URL` | URL de la API backend | `http://localhost:5000/api` |

---

## 📡 API Endpoints

### Autenticación

- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/register` - Registrar usuario (solo admin)
- `GET /api/auth/verify` - Verificar token

### Productos

- `GET /api/products` - Listar productos
- `POST /api/products` - Crear producto
- `PUT /api/products/:id` - Actualizar producto
- `PATCH /api/products/:id/stock` - Ajustar stock
- `DELETE /api/products/:id` - Desactivar producto

### Ventas

- `POST /api/sales` - Registrar venta
- `GET /api/sales` - Listar ventas
- `GET /api/sales/:id` - Detalle de venta
- `GET /api/sales/ticket/:ticketId` - Buscar por ticket

### Reportes

- `GET /api/reports/dashboard` - Métricas del día
- `GET /api/reports/products/top-selling` - Top vendidos
- `GET /api/reports/products/low-rotation` - Baja rotación
- `GET /api/reports/products/profit-margin` - Márgenes
- `GET /api/reports/sales/weekly` - Ventas semanales

Ver documentación completa en `docs/documentacion.md`

---

## 🎨 Reglas de Diseño

### Principios UI/UX

- ✅ Minimalismo: interfaces limpias sin elementos innecesarios
- ✅ Solo iconos de Lucide React (NO emojis)
- ✅ NO usar `alert()`, `confirm()` o `prompt()` nativos
- ✅ Notificaciones con React Hot Toast
- ✅ Confirmaciones con modal custom (`ConfirmDialog`)
- ✅ NO inline styles, solo clases de Tailwind
- ✅ Feedback inmediato en todas las acciones

### Localización Chile

- **Moneda:** `$ 1.500` (sin decimales, separador de miles con punto)
- **IVA:** 19% fijo (incluido en precios)
- **Fecha:** DD/MM/YYYY
- **Hora:** HH:MM (24 horas)
- **Zona horaria:** America/Santiago

---

## 🔐 Seguridad

- ✅ Contraseñas hasheadas con bcryptjs (10 salt rounds)
- ✅ Tokens JWT con expiración de 24 horas
- ✅ Middleware de autenticación en todas las rutas protegidas
- ✅ Validación de rol en endpoints críticos
- ✅ Helmet.js para headers de seguridad
- ✅ CORS configurado
- ✅ Variables sensibles en `.env` (no commiteadas)

---

## 🐛 Troubleshooting

### Error: "Cannot connect to MongoDB"

**Solución:** Verificar IP whitelist en MongoDB Atlas (debe incluir `0.0.0.0/0` o IP específica)

### Error: "CORS error" en frontend

**Solución:** Configurar `CORS_ORIGIN` en backend para permitir origen del frontend

### Error: "Token expirado"

**Solución:** El sistema detecta automáticamente tokens expirados y redirige a login con mensaje amigable

### Puerto 5173 o 5000 en uso

**Solución:**
```bash
# Windows
netstat -ano | findstr :5173
taskkill /PID <pid> /F

# Linux/Mac
lsof -ti:5173 | xargs kill
```

### Vite no reconoce cambios

**Solución:** Reiniciar el servidor de desarrollo (`Ctrl+C` y `npm run dev`)

---

## 📝 Notas Importantes

### Para Desarrollo

- El backend usa **nodemon** para hot-reload automático
- El frontend usa **Vite HMR** (Hot Module Replacement)
- Los atajos de teclado solo funcionan en la página POS
- El banner offline solo aparece cuando hay cambio de estado de conexión

### Para Producción

- Cambiar `NODE_ENV=production` en backend
- Usar HTTPS obligatorio
- Configurar `CORS_ORIGIN` con dominio real
- Generar nuevo `JWT_SECRET` seguro
- Configurar backups automáticos en MongoDB Atlas
- Considerar usar variables de entorno del hosting (Render, Railway, etc.)

---

## 🤝 Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

---

## 📄 Licencia

Este proyecto es privado/propietario.

---

## 👨‍💻 Autor

Desarrollado con ❤️ para PYMES en Chile

---

## 📞 Soporte

Para reportar bugs o solicitar features:
- Crear un issue en GitHub
- Contactar al equipo de desarrollo

---

**Última actualización:** Enero 2026  
**Versión:** 1.0.0

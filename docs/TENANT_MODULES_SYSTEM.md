# Sistema de Módulos por Tenant - Multi-Tenant

## Problema Resuelto

**Situación Anterior:**
- El sistema usaba un modelo `LicenseConfig` GLOBAL que controlaba los módulos habilitados para TODO el sistema
- Todos los tenants veían los mismos módulos sin importar lo que hubieran contratado
- El middleware `validateFeature` obtenía la licencia global, no la del tenant específico

**Solución Implementada:**
- Cada tenant ahora tiene su propia configuración de módulos
- Los módulos se seleccionan al crear un nuevo cliente
- Los módulos pueden editarse desde la gestión de tenants
- El middleware valida los módulos del tenant del usuario, no los globales
- Los superadmin no están sujetos a validación de módulos (tienen acceso total)

---

## Cambios Implementados

### 1. Backend - Modelo Tenant (`backend/models/Tenant.js`)

**Agregado:**
- Campo `modules` con 8 módulos configurables:
  - `inventory`: Gestión de Inventario (habilitado por defecto)
  - `purchase_orders`: Órdenes de Compra
  - `returns`: Devoluciones
  - `advanced_reports`: Reportes Avanzados
  - `expenses`: Control de Gastos
  - `suppliers`: Gestión de Proveedores
  - `multiple_users`: Múltiples Usuarios (habilitado por defecto)
  - `barcode_scanner`: Escáner de Códigos (habilitado por defecto)

- Método `isModuleEnabled(moduleName)` para verificar si un módulo está habilitado

**Configuración por defecto:**
```javascript
modules: {
  inventory: { enabled: true },
  purchase_orders: { enabled: false },
  returns: { enabled: false },
  advanced_reports: { enabled: false },
  expenses: { enabled: false },
  suppliers: { enabled: false },
  multiple_users: { enabled: true },
  barcode_scanner: { enabled: true }
}
```

---

### 2. Backend - Crear Cliente (`backend/controllers/clientAdminController.js`)

**Modificado:**
- La función `createClientAdmin` ahora acepta un campo `modules` en el body del request
- Los módulos seleccionados se guardan en el tenant al momento de creación
- Si no se envían módulos, se usan los valores por defecto del schema

**Ejemplo de request:**
```javascript
POST /api/license/create-admin
{
  "name": "Admin",
  "email": "admin@cliente.com",
  "password": "123456",
  "businessName": "Mi Negocio",
  "modules": {
    "inventory": { "enabled": true },
    "purchase_orders": { "enabled": true },
    "returns": { "enabled": false },
    // ... resto de módulos
  }
}
```

---

### 3. Backend - Middleware de Validación (`backend/middleware/validateFeature.js`)

**Cambio Crítico:**
- **ANTES:** Obtenía la licencia global con `LicenseConfig.getActiveLicense()`
- **AHORA:** Obtiene el tenant del usuario desde `req.user.tenantId` y verifica sus módulos

**Lógica:**
1. Si el usuario es `superadmin`, pasa directamente (acceso total)
2. Obtiene el tenant del `req.user.tenantId`
3. Verifica que el tenant exista y esté activo
4. Verifica que el módulo esté habilitado con `tenant.isModuleEnabled(moduleName)`
5. Si no está habilitado, retorna 403 con mensaje específico

**Ejemplo de uso en rutas:**
```javascript
const { validateFeature } = require('../middleware/validateFeature');

// Solo usuarios de tenants con el módulo 'purchase_orders' habilitado
router.get('/purchase-orders', protect, validateFeature('purchase_orders'), getPurchaseOrders);
```

---

### 4. Backend - Actualizar Tenant (`backend/controllers/tenantController.js`)

**Agregado:**
- La función `updateTenant` ahora acepta un campo `modules` en el body
- Permite actualizar qué módulos tiene habilitados un tenant existente
- Usa `tenant.markModified('modules')` para que Mongoose detecte los cambios en el objeto nested

**Ejemplo de request:**
```javascript
PUT /api/tenants/:id
{
  "name": "Negocio Actualizado",
  "modules": {
    "purchase_orders": { "enabled": true },
    "expenses": { "enabled": true }
  }
}
```

---

### 5. Frontend - Crear Cliente (`frontend/src/pages/admin/LicenseManagement.jsx`)

**Agregado:**
- Checkboxes para seleccionar módulos al crear un nuevo cliente
- Estado `adminForm.modules` con los 8 módulos
- Función `toggleAdminFormModule` para activar/desactivar módulos
- Objeto `moduleNames` con los nombres en español de cada módulo
- Sección visual con checkboxes clickeables en el formulario de creación

**Interfaz:**
- Cada módulo se muestra como una tarjeta clickeable
- Verde si está habilitado, gris si está deshabilitado
- Checkbox + nombre del módulo + checkmark visual

---

### 6. Frontend - Editar Tenant (`frontend/src/pages/admin/TenantManagement.jsx`)

**Agregado:**
- Checkboxes para editar módulos de un tenant existente
- Función `openEditModal` ahora carga los módulos del tenant
- Función `toggleModuleInEdit` para cambiar módulos en el modal de edición
- Sección de "Módulos Habilitados" en el modal de edición

**Interfaz:**
- Al editar un tenant, el superadmin puede ver y cambiar sus módulos
- Los cambios se envían al backend y se guardan en el tenant

---

## Cómo Usar el Sistema

### Como Superadmin - Crear Nuevo Cliente

1. Ir a **Gestión de Licencias** (LicenseManagement)
2. Clic en "Crear Cliente"
3. Llenar información de la empresa y del administrador
4. **Seleccionar los módulos que el cliente contrató** marcando los checkboxes
5. Clic en "Crear Cliente y Administrador"
6. El tenant se crea con solo los módulos seleccionados habilitados

### Como Superadmin - Editar Módulos de Cliente Existente

1. Ir a **Gestión de Cuentas** (TenantManagement)
2. Clic en el botón de editar (ícono de lápiz) del tenant
3. Scroll hasta la sección "Módulos Habilitados"
4. Marcar/desmarcar los módulos según corresponda
5. Clic en "Guardar Cambios"
6. Los cambios se aplican inmediatamente

### Como Usuario de Tenant

- Solo verá y podrá acceder a las funcionalidades de los módulos que su tenant tiene habilitados
- Si intenta acceder a un módulo deshabilitado, recibirá un error 403:
  ```json
  {
    "message": "El módulo 'Órdenes de Compra' no está disponible en su licencia. Contacte al proveedor para habilitarlo.",
    "feature": "purchase_orders",
    "enabled": false
  }
  ```

---

## Módulos Disponibles

| Clave | Nombre | Descripción | Por Defecto |
|-------|--------|-------------|-------------|
| `inventory` | Gestión de Inventario | Control avanzado de stock, movimientos y alertas | ✅ Habilitado |
| `purchase_orders` | Órdenes de Compra | Gestión de órdenes de compra y recepción de mercadería | ❌ Deshabilitado |
| `returns` | Devoluciones | Sistema de devoluciones y reembolsos | ❌ Deshabilitado |
| `advanced_reports` | Reportes Avanzados | Reportes de rentabilidad, rotación y análisis de productos | ❌ Deshabilitado |
| `expenses` | Control de Gastos | Registro y seguimiento de gastos operacionales | ❌ Deshabilitado |
| `suppliers` | Gestión de Proveedores | Administración de proveedores y compras | ❌ Deshabilitado |
| `multiple_users` | Múltiples Usuarios | Gestión de múltiples cajeros y roles | ✅ Habilitado |
| `barcode_scanner` | Escáner de Códigos | Escaneo de códigos de barras y búsqueda automática | ✅ Habilitado |

---

## Notas Importantes

### Para Tenants Existentes

Los tenants creados ANTES de esta actualización necesitan que se les asigne la configuración de módulos. Tienen dos opciones:

1. **Automático:** El schema tiene valores por defecto que se aplicarán
2. **Manual:** El superadmin debe editar cada tenant y seleccionar sus módulos

### Superadmin

- Los superadmin **NO** están sujetos a validación de módulos
- Tienen acceso total a todas las funcionalidades sin restricciones
- Esto permite administrar el sistema completo

### Migración de Datos

Si tienes tenants existentes en producción, considera ejecutar un script de migración:

```javascript
// Script de ejemplo para actualizar tenants existentes
const Tenant = require('./models/Tenant');

async function migrateExistingTenants() {
  const tenants = await Tenant.find({});
  
  for (const tenant of tenants) {
    // Si el tenant no tiene módulos definidos, el schema aplicará los defaults
    // Pero puedes personalizarlo aquí si es necesario
    
    if (!tenant.modules || Object.keys(tenant.modules).length === 0) {
      tenant.modules = {
        inventory: { enabled: true },
        purchase_orders: { enabled: true }, // Habilitar para clientes existentes
        returns: { enabled: true },
        advanced_reports: { enabled: true },
        expenses: { enabled: true },
        suppliers: { enabled: true },
        multiple_users: { enabled: true },
        barcode_scanner: { enabled: true }
      };
      
      await tenant.save();
      console.log(`Tenant ${tenant.name} actualizado con módulos`);
    }
  }
}
```

---

## Flujo de Validación

```
┌─────────────────┐
│ Usuario intenta │
│ acceder a ruta  │
└────────┬────────┘
         │
         ▼
┌─────────────────────┐
│ Middleware protect  │
│ valida JWT          │
└────────┬────────────┘
         │
         ▼
┌─────────────────────────┐
│ ¿Es superadmin?         │
└────────┬────────────────┘
         │
    ┌────┴────┐
   Sí         No
    │          │
    │          ▼
    │   ┌──────────────────┐
    │   │ validateFeature  │
    │   │ obtiene tenant   │
    │   └────────┬─────────┘
    │            │
    │            ▼
    │   ┌──────────────────┐
    │   │ ¿Tenant activo?  │
    │   └────────┬─────────┘
    │            │
    │       ┌────┴────┐
    │      Sí         No → 403 Tenant desactivado
    │       │
    │       ▼
    │   ┌──────────────────────┐
    │   │ ¿Módulo habilitado?  │
    │   └────────┬─────────────┘
    │            │
    │       ┌────┴────┐
    │      Sí         No → 403 Módulo no disponible
    │       │
    └───────┴──────┐
                   │
                   ▼
            ┌─────────────┐
            │ Acceso      │
            │ Permitido   │
            └─────────────┘
```

---

## Testing

### Probar Creación de Cliente con Módulos Específicos

1. Login como superadmin
2. Crear nuevo cliente con solo "inventory" y "multiple_users" habilitados
3. Login con el admin del nuevo cliente
4. Intentar acceder a "Órdenes de Compra" → Debe dar error 403
5. Acceder a "Inventario" → Debe funcionar correctamente

### Probar Edición de Módulos

1. Login como superadmin
2. Editar un tenant existente
3. Habilitar el módulo "purchase_orders"
4. Login con un usuario de ese tenant
5. Ahora debe poder acceder a "Órdenes de Compra"

---

## Archivo
**Creado:** 2025
**Última actualización:** 2025
**Autor:** Sistema de gestión multi-tenant

# 🧪 Checklist de Testing - Sistema POS

Usa esta lista para verificar que todas las funcionalidades críticas funcionan correctamente.

## ✅ Autenticación

- [ ] Login con credenciales correctas redirige a Dashboard
- [ ] Login con credenciales incorrectas muestra error
- [ ] Token expirado muestra toast "Sesión expirada" y redirige a login
- [ ] Logout limpia sesión y redirige a login
- [ ] Rutas protegidas redirigen a login si no hay token

## ✅ Dashboard

- [ ] Lazy loading: página carga con spinner inicial
- [ ] Cards de métricas muestran datos correctos
- [ ] Gráfico de ventas se renderiza
- [ ] Productos críticos muestran cantidad correcta
- [ ] Links funcionan correctamente

## ✅ Inventario

- [ ] Tabla de productos carga correctamente
- [ ] Búsqueda filtra productos en tiempo real
- [ ] Filtro por categoría funciona
- [ ] Filtro por stock crítico funciona
- [ ] Modal crear producto:
  - [ ] Validaciones funcionan
  - [ ] SKU duplicado muestra error
  - [ ] Guardar crea producto y actualiza tabla
- [ ] Modal editar producto:
  - [ ] Pre-rellena datos correctos
  - [ ] SKU está deshabilitado
  - [ ] Guardar actualiza producto
- [ ] Ajuste de stock modifica cantidad
- [ ] Desactivar producto lo oculta de POS pero aparece en inventario

## ✅ Punto de Venta (POS) - CRÍTICO

### Atajos de Teclado
- [ ] **F2:** Focus en búsqueda funciona
- [ ] **F4:** Abre modal de pago (solo si hay items y hay conexión)
- [ ] **Esc:** Cierra modal de pago

### Búsqueda y Selección
- [ ] Búsqueda por nombre filtra productos
- [ ] Click en producto lo agrega al carrito
- [ ] Producto duplicado incrementa cantidad
- [ ] Scanner de código de barras agrega producto

### Carrito
- [ ] Botón + incrementa cantidad (máximo = stock)
- [ ] Botón - decrementa cantidad (mínimo = 1)
- [ ] Botón X elimina item del carrito
- [ ] Total se calcula correctamente
- [ ] Descuento general se aplica al total

### Pago
- [ ] Botón "Pagar" deshabilitado si carrito vacío
- [ ] Botón "Pagar" deshabilitado si offline
- [ ] Modal de pago muestra total correcto
- [ ] Método EFECTIVO:
  - [ ] Muestra campo "Monto Recibido"
  - [ ] Calcula vuelto automáticamente
  - [ ] Valida monto >= total
- [ ] Método DÉBITO/CRÉDITO/TRANSFERENCIA:
  - [ ] No muestra campo de monto recibido
  - [ ] Asume pago exacto
- [ ] Confirmar venta:
  - [ ] Decrementa stock de productos
  - [ ] Genera ticketId único
  - [ ] Limpia carrito
  - [ ] Muestra toast de éxito
  - [ ] Abre modal de ticket impreso

### Detección Offline
- [ ] Desconectar internet → banner rojo aparece arriba
- [ ] Botón "Pagar" se deshabilita
- [ ] F4 muestra toast "No hay conexión"
- [ ] Reconectar internet → banner verde aparece 3 segundos

## ✅ Ventas

- [ ] Tabla lista ventas correctamente
- [ ] Filtro por fecha inicio/fin funciona
- [ ] Botón "Exportar CSV":
  - [ ] Deshabilitado si no hay ventas
  - [ ] Genera archivo .csv descargable
  - [ ] CSV contiene todas las columnas correctas
  - [ ] CSV se abre correctamente en Excel
- [ ] Click en ticket abre modal de detalle
- [ ] Detalle muestra items, totales y método de pago

## ✅ Reportes

- [ ] Lazy loading funciona
- [ ] Selector de período cambia datos
- [ ] **Top 10 Más Vendidos:**
  - [ ] Muestra productos correctos
  - [ ] Ordenados por cantidad vendida
  - [ ] Revenue en formato CLP
- [ ] **Productos Baja Rotación:**
  - [ ] Muestra productos que menos se venden
  - [ ] Incluye stock actual
- [ ] **Márgenes de Ganancia:**
  - [ ] Muestra Top 20 por rentabilidad
  - [ ] Cálculo de margen unitario correcto
  - [ ] Ganancia total calculada (precio-costo) × vendidas
  - [ ] Colores: verde >30%, amarillo 15-30%, rojo <15%
- [ ] Botón "Exportar Excel" funciona (si está implementado)

## ✅ Configuración (Settings)

- [ ] Solo accesible para admin
- [ ] Tabs funcionan (Negocio, Usuarios, Ordenar Panel)
- [ ] **Business Settings:**
  - [ ] Campos editables
  - [ ] Guardar actualiza configuración
- [ ] **Usuarios:**
  - [ ] Lista usuarios activos
  - [ ] Crear usuario funciona
  - [ ] Editar usuario funciona
  - [ ] Eliminar usuario usa modal de confirmación (no alert)
  - [ ] Permisos por panel se guardan
- [ ] **Ordenar Panel:**
  - [ ] Drag & drop reordena items
  - [ ] Botón guardar persiste orden
  - [ ] Sidebar se actualiza inmediatamente
  - [ ] Orden persiste al recargar página

## ✅ Sidebar

- [ ] Muestra solo paneles permitidos para el usuario
- [ ] Orden personalizado se respeta
- [ ] Links activos resaltan correctamente
- [ ] Responsive: colapsa en móvil

## ✅ Gastos, Proveedores, Compras, Devoluciones

- [ ] CRUD básico funciona en cada módulo
- [ ] Confirmaciones de eliminación usan modal (no confirm())
- [ ] Toasts se muestran en acciones

## ✅ Performance

- [ ] Carga inicial < 3 segundos
- [ ] Lazy loading reduce bundle inicial
- [ ] Búsquedas responden en < 300ms
- [ ] No hay memory leaks (verificar con DevTools)

## ✅ Errores y Edge Cases

- [ ] Stock insuficiente bloquea venta con mensaje claro
- [ ] SKU duplicado muestra error sin crashear
- [ ] Campos vacíos en formularios muestran validaciones
- [ ] 404 redirige a página apropiada
- [ ] Errores de red muestran toasts, no alerts

---

## 🎯 Testing de Producción

Antes de desplegar:

- [ ] Variables de entorno configuradas correctamente
- [ ] JWT_SECRET cambiado por uno seguro
- [ ] CORS_ORIGIN configurado con dominio real
- [ ] MongoDB Atlas IP whitelist actualizada
- [ ] Build de producción funciona: `npm run build`
- [ ] Preview del build funciona: `npm run preview`

---

## 📝 Notas de Testing

Registra aquí problemas encontrados:

```
Fecha: _____________
Problema: ___________________________________________
Módulo: ____________
Severidad: [ ] Crítico [ ] Alto [ ] Medio [ ] Bajo
Pasos para reproducir:
1. 
2. 
3. 
```

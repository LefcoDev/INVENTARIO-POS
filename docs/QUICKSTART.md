# 🚀 Inicio Rápido - POS Sistema Chile

Esta guía te ayudará a tener el sistema funcionando en menos de 10 minutos.

## ✅ Prerequisitos

Antes de comenzar, asegúrate de tener instalado:
- [Node.js v18+](https://nodejs.org/) (verifica con `node --version`)
- npm (viene con Node.js)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) (local)

## 📝 Paso 1: Instalar MongoDB Local

1. Descarga e instala [MongoDB Community Server](https://www.mongodb.com/try/download/community)
2. Durante la instalación, selecciona "Install MongoDB as a Service"
3. MongoDB se ejecutará automáticamente en `localhost:27017`
4. (Opcional) Instala [MongoDB Compass](https://www.mongodb.com/try/download/compass) para visualizar la base de datos

## 🔧 Paso 2: Instalar Todo el Proyecto

```bash
# En la raíz del proyecto, instalar dependencias globales
npm install

# Instalar dependencias de backend y frontend
npm run install-all
```

## ⚙️ Paso 3: Configurar Variables de Entorno

### Backend
Crear archivo `backend/.env`:
```bash
PORT=5000
MONGO_URI=mongodb://localhost:27017/posdb
JWT_SECRET=mi_secreto_super_seguro_123456789_cambiar_en_produccion
NODE_ENV=development
```

### Frontend  
Crear archivo `frontend/.env`:
```bash
VITE_API_URL=http://localhost:5000/api
```

**✅ MongoDB Local:** La base de datos `posdb` se creará automáticamente en tu MongoDB local.

## 👤 Paso 4: Crear Usuario Admin y Categorías

```bash
# Desde la raíz del proyecto
npm run setup
```

Esto creará:
- **Usuario Admin:**
  - Email: `admin@pos.com`
  - Contraseña: `admin123`
- **8 Categorías** predeterminadas (Abarrotes, Bebidas, Lácteos, etc.)

## 🚀 Paso 5: Iniciar Todo (Backend + Frontend + Electron)

```bash
# Un solo comando para iniciar todo
npm run dev
```

Esto ejecutará automáticamente:
1. ✅ Backend (puerto 5000)
2. ✅ Frontend (puerto 5173)
3. ✅ Aplicación Electron (ventana de escritorio)

Verás en la terminal:
```
[backend] MongoDB Conectado: cluster0-xxx.mongodb.net
[backend] Servidor corriendo en modo development en puerto 5000
[frontend] VITE ready in XXXms
[frontend] ➜  Local:   http://localhost:5173/
[electron] Electron app iniciada
```

✅ **¡Todo listo!** Se abrirá automáticamente una ventana de Electron con la aplicación.

## 🎉 Paso 6: ¡Usar la Aplicación!

1. La aplicación se abrirá automáticamente en una ventana de Electron
2. Inicia sesión con:
   - **Email:** `admin@pos.com`
   - **Contraseña:** `admin123`
3. ¡Listo! Ya puedes:
   - Agregar productos en "Inventario"
   - Realizar ventas en "Punto de Venta"
   - Ver reportes en "Dashboard"

> 💡 **Nota:** También puedes acceder vía navegador web en `http://localhost:5173` si lo prefieres.

## 📋 Checklist de Verificación

Marca cada paso que completes:

- [ ] Node.js instalado (v18+)
- [ ] Cuenta MongoDB Atlas creada
- [ ] Connection string copiado
- [ ] Backend: `npm install` ejecutado
- [ ] Backend: archivo `.env` creado con connection string
- [ ] Backend: `npm run setup:admin` ejecutado exitosamente
- [ ] Backend: `npm run setup:categories` ejecutado exitosamente
- [ ] Backend: `npm run dev` corriendo sin errores
- [ ] Frontend: `npm install` ejecutado
- [ ] Frontend: archivo `.env` creado
- [ ] Frontend: `npm run dev` corriendo sin errores
- [ ] Aplicación abierta en navegador
- [ ] Login exitoso con credenciales admin

## 🆘 ¿Problemas?
Raíz: `npm install` ejecutado
- [ ] Raíz: `npm run install-all` ejecutado
- [ ] Backend: archivo `.env` creado con connection string
- [ ] Frontend: archivo `.env` creado
- [ ] Raíz: `npm run setup` ejecutado exitosamente
- [ ] Raíz: `npm run dev` corriendo sin errores
- [ ] Aplicación Electron abierta automáticamente `frontend/.env`

### Error: "Module not found"
- Ejecuta `npm install` en la carpeta correspondiente
- Verifica que estés en el directorio correcto

### Frontend no carga
- Verifica que el backend esté corriendo
- Revisa que `VITE_API_URL` en `frontend/.env` apunte a `http://localhost:5000/api`
- Abre las herramientas de desarrollador (F12) y revisa errores en la consola

## 🎓 Próximos Pasos

Una vez que tengas todo funcionando:

1. **Agrega productos:** Ve a "Inventario" y crea algunos productos de prueba
2. **Prueba el POS:** Ve a "Punto de Venta" y simula una compra
3. **Explora reportes:** Revisa el Dashboard y el historial de ventas
4. **Crea usuarios:** (Como admin) Crea usuarios cajeros para tu equipo
5. **Lee la documentación completa** en [README.md](README.md)

## 💡 Consejos

- **Desarrollo:** Mantén ambas terminales (backend y frontend) abiertas
- **Seguridad:** Cambia la contraseña del admin después del primer login
- **Datos de prueba:** Crea algunos productos para probar el sistema
- **Backup:** MongoDB Atlas hace backups automáticos de tu base de datos

---

**¿Todo funcionando?** 🎊 ¡Felicitaciones! Ya tienes tu sistema POS listo para usar.

**¿Aún con problemas?** Revisa el [README completo](README.md) o contacta al soporte.

# ✅ Checklist Pre-Producción - Sistema POS

**Usa este checklist antes de deployar a producción**

---

## 🔒 Seguridad

- [ ] Variables de entorno configuradas (`.env` creados)
- [ ] `JWT_SECRET` cambiado (mínimo 32 caracteres aleatorios)
- [ ] Contraseña admin cambiada (no usar `admin123`)
- [ ] MongoDB Atlas con IP whitelist configurada
- [ ] CORS con dominio específico (no usar `*` en producción)
- [ ] No hay credenciales hardcodeadas en código
- [ ] Archivos `.env` en `.gitignore`

**Generar JWT_SECRET seguro:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 📦 Build y Dependencias

- [ ] `npm install` ejecutado en backend y frontend
- [ ] `npm run build` en frontend genera `dist/` sin errores
- [ ] No hay vulnerabilidades críticas (`npm audit`)
- [ ] Dependencies actualizadas a versiones estables
- [ ] Build de producción probado con `npm run preview`

---

## 🧪 Testing

- [ ] Login funciona correctamente
- [ ] Creación de productos funciona
- [ ] Proceso de venta completo (agregar productos → pagar)
- [ ] Reportes cargan datos correctamente
- [ ] Exportación CSV funciona
- [ ] Offline detection muestra banner
- [ ] Atajos de teclado funcionan (F2, F4, Esc)
- [ ] Token expirado muestra toast (no crash)
- [ ] Responsive en móvil (< 768px)

Ver [TESTING.md](TESTING.md) para checklist completo (161 tests).

---

## 🌐 Backend (API)

- [ ] Variable `PORT` configurada (default: 5000)
- [ ] Variable `MONGO_URI` apunta a MongoDB Atlas
- [ ] Variable `NODE_ENV=production`
- [ ] Variable `CORS_ORIGIN` con URL del frontend
- [ ] Servidor responde en `/api/products` (debe retornar 401)
- [ ] Logs de Morgan configurados
- [ ] Helmet habilitado para seguridad

**Verificar conexión:**
```bash
curl https://tu-backend.com/api/products
# Debe retornar: {"message":"Token no proporcionado"}
```

---

## 🎨 Frontend (Web App)

- [ ] Variable `VITE_API_URL` apunta al backend
- [ ] Build genera archivos en `dist/`
- [ ] Tamaño de bundle < 500KB (gzip)
- [ ] Lazy loading funciona (ver PageLoader)
- [ ] No hay errores en consola del navegador
- [ ] Assets estáticos cargan correctamente
- [ ] Favicon existe

**Verificar build:**
```bash
cd frontend
npm run build
npm run preview  # Probar en http://localhost:4173
```

---

## 💻 Electron (Desktop - Opcional)

- [ ] Ícono `icon.png` existe en `public/`
- [ ] `electron-builder.json` configurado
- [ ] Scripts de build en `package.json`
- [ ] Build genera instaladores sin errores
- [ ] Instalador probado en OS objetivo

**Generar instaladores:**
```bash
cd frontend
npm run electron:build:win   # Windows
npm run electron:build:mac   # macOS
npm run electron:build:linux # Linux
```

---

## 🗄️ MongoDB Atlas

- [ ] Cluster creado (M0 Free tier OK)
- [ ] Usuario de BD creado con permisos correctos
- [ ] IP whitelist configurada (0.0.0.0/0 o IPs específicas)
- [ ] Connection string copiado y en `.env`
- [ ] Base de datos tiene índices necesarios
- [ ] Backups automáticos configurados

**Verificar conexión:**
```bash
# En backend
node -e "require('dotenv').config(); const mongoose = require('mongoose'); mongoose.connect(process.env.MONGO_URI).then(() => console.log('✓ Conectado')).catch(e => console.error('✗ Error:', e))"
```

---

## 📊 Performance

- [ ] Lighthouse Score > 80 (Performance)
- [ ] Lazy loading implementado (verificar Network tab)
- [ ] Imágenes optimizadas (< 100KB cada una)
- [ ] No hay memory leaks (probar 30 min de uso)
- [ ] Tiempo de carga inicial < 3 segundos

**Medir performance:**
```bash
# Chrome DevTools
F12 → Lighthouse → Generate Report
```

---

## 📝 Documentación

- [ ] README.md actualizado
- [ ] TESTING.md con casos de prueba
- [ ] DEPLOYMENT.md con instrucciones de deploy
- [ ] STATUS.md con estado actual del proyecto
- [ ] Comentarios en funciones críticas

---

## 🚀 Deployment

### Render (Backend)

- [ ] Repositorio conectado a Render
- [ ] Root directory: `backend`
- [ ] Build command: `npm install`
- [ ] Start command: `npm start`
- [ ] Variables de entorno configuradas
- [ ] Health check respondiendo

### Vercel (Frontend)

- [ ] Repositorio conectado a Vercel
- [ ] Root directory: `frontend`
- [ ] Framework preset: `Vite`
- [ ] Build command: `npm run build`
- [ ] Output directory: `dist`
- [ ] Variable `VITE_API_URL` configurada

### Post-Deploy

- [ ] URLs de producción funcionan
- [ ] Login con usuario admin funciona
- [ ] Crear producto de prueba funciona
- [ ] Registrar venta funciona
- [ ] CORS permite peticiones del frontend
- [ ] SSL activo (HTTPS)
- [ ] Dominio custom configurado (opcional)

---

## 🔍 Validación Automática

Ejecuta el script de validación:

```bash
bash validate.sh
```

**Debe retornar:**
```
✓ Éxitos: 50+
⚠ Advertencias: 0-2
✗ Errores: 0

🎉 Sistema listo para producción
```

---

## 📈 Monitoreo Post-Deploy

- [ ] Logs de Render sin errores
- [ ] Métricas de Vercel normales
- [ ] MongoDB Atlas connections estables
- [ ] Prueba de carga con 10+ usuarios simultáneos
- [ ] Backup de BD funcionando

---

## 🐛 Troubleshooting

### Error: "CORS blocked"
```javascript
// backend/server.js
app.use(cors({
  origin: 'https://tu-frontend.vercel.app',
  credentials: true
}));
```

### Error: "Cannot GET /"
```javascript
// Vercel routing fix
// vercel.json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

### Error: "MongoNetworkError"
- Verificar IP whitelist en MongoDB Atlas
- Verificar connection string en `.env`

---

## 📞 Contacto

Si tienes dudas, revisa la documentación completa:
- [README.md](README.md)
- [TESTING.md](TESTING.md)
- [DEPLOYMENT.md](DEPLOYMENT.md)
- [STATUS.md](STATUS.md)

---

**Fecha:** 2025-01-22  
**Versión:** 1.0.0

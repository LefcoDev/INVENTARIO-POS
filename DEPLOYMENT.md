# 🚀 Guía de Deployment - Sistema POS

Esta guía cubre el despliegue del sistema POS tanto en la nube (web) como en desktop (Electron).

---

## 📦 Preparación General

### 1. Verificar Variables de Entorno

#### Backend
```env
PORT=5000
MONGO_URI=mongodb+srv://usuario:password@cluster.mongodb.net/posdb
JWT_SECRET=<secreto-seguro-32-caracteres-minimo>
NODE_ENV=production
CORS_ORIGIN=https://tu-frontend.vercel.app
```

#### Frontend
```env
VITE_API_URL=https://tu-backend.onrender.com/api
```

### 2. Generar JWT Secret Seguro

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 🌐 Deployment Web

### Backend (Render.com / Railway.app / Heroku)

#### Opción A: Render.com (Recomendado)

1. **Crear cuenta en [Render.com](https://render.com)**

2. **Nuevo Web Service:**
   - Connect GitHub repository
   - Root Directory: `backend`
   - Environment: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`

3. **Variables de Entorno:**
   ```
   PORT=5000
   MONGO_URI=mongodb+srv://...
   JWT_SECRET=<secreto>
   NODE_ENV=production
   CORS_ORIGIN=https://tu-frontend.vercel.app
   ```

4. **Deploy automático** en cada push a `main`

#### Opción B: Railway.app

```bash
# Instalar Railway CLI
npm install -g @railway/cli

# Login
railway login

# Inicializar proyecto
cd backend
railway init

# Configurar variables
railway variables set MONGO_URI=mongodb+srv://...
railway variables set JWT_SECRET=<secreto>
railway variables set NODE_ENV=production

# Deploy
railway up
```

### Frontend (Vercel / Netlify)

#### Opción A: Vercel (Recomendado)

1. **Crear cuenta en [Vercel.com](https://vercel.com)**

2. **Import Project:**
   - Connect GitHub repository
   - Root Directory: `frontend`
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`

3. **Environment Variables:**
   ```
   VITE_API_URL=https://tu-backend.onrender.com/api
   ```

4. **Deploy** - automático en cada push

#### Opción B: Netlify

```bash
# Instalar Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Build local
cd frontend
npm run build

# Deploy
netlify deploy --prod --dir=dist
```

### Configurar CORS en Backend

Una vez desplegado el frontend, actualizar `CORS_ORIGIN` en backend:

```env
CORS_ORIGIN=https://tu-app.vercel.app
```

---

## 💻 Deployment Desktop (Electron)

### Prerrequisitos

```bash
cd frontend
npm install electron electron-builder --save-dev
```

### Build para Windows

```bash
# En Windows
npm run electron:build

# Salida:
# dist-electron/POS Sistema Chile-1.0.0-x64.exe
# dist-electron/POS Sistema Chile-1.0.0-portable.exe
```

**Instaladores generados:**
- `nsis` → Instalador con wizard
- `portable` → Ejecutable sin instalación

### Build para macOS

```bash
# En macOS
npm run electron:build

# Salida:
# dist-electron/POS Sistema Chile-1.0.0-x64.dmg
# dist-electron/POS Sistema Chile-1.0.0-arm64.dmg (Apple Silicon)
```

### Build para Linux

```bash
# En Linux
npm run electron:build

# Salida:
# dist-electron/POS Sistema Chile-1.0.0-x64.AppImage
# dist-electron/POS Sistema Chile-1.0.0-x64.deb
```

### Build Multi-Plataforma (desde Windows con Docker)

```bash
# Requiere Docker Desktop
docker run --rm -ti \
  --env-file <(env | grep -iE 'DEBUG|NODE_|ELECTRON_|YARN_|NPM_|CI|CIRCLE|TRAVIS_TAG|TRAVIS|TRAVIS_REPO_|TRAVIS_BUILD_|TRAVIS_BRANCH|TRAVIS_PULL_REQUEST_|APPVEYOR_|CSC_|GH_|GITHUB_|BT_|AWS_|STRIP|BUILD_') \
  --env ELECTRON_CACHE="/root/.cache/electron" \
  --env ELECTRON_BUILDER_CACHE="/root/.cache/electron-builder" \
  -v ${PWD}:/project \
  -v ~/.cache/electron:/root/.cache/electron \
  -v ~/.cache/electron-builder:/root/.cache/electron-builder \
  electronuserland/builder:wine \
  /bin/bash -c "npm run electron:build -- --win --mac --linux"
```

### Configuración de Icono

Crear iconos en diferentes tamaños:

```
frontend/public/
├── icon.png       # 512x512 o 1024x1024
├── icon.icns      # macOS (generar con iconutil)
└── icon.ico       # Windows (generar con ImageMagick)
```

**Generar iconos:**

```bash
# Windows (.ico)
magick convert icon.png -define icon:auto-resize=256,128,96,64,48,32,16 icon.ico

# macOS (.icns) - requiere iconutil (solo en Mac)
mkdir icon.iconset
sips -z 16 16 icon.png --out icon.iconset/icon_16x16.png
sips -z 32 32 icon.png --out icon.iconset/icon_16x16@2x.png
# ... (más tamaños)
iconutil -c icns icon.iconset
```

---

## 🔐 MongoDB Atlas Setup

### 1. Crear Cluster

1. Ir a [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create New Cluster (M0 Free)
3. Región: `São Paulo` (más cercana a Chile)

### 2. Configurar Acceso

**Database Access:**
- Create User: `posuser`
- Password: `<strong-password>`
- Built-in Role: `Read and write to any database`

**Network Access:**
- Add IP: `0.0.0.0/0` (permitir desde cualquier IP)
- O agregar IPs específicas de Render/Railway

### 3. Obtener Connection String

```
Databases → Connect → Connect your application
→ Copy connection string
```

Resultado:
```
mongodb+srv://posuser:<password>@cluster0.xxxxx.mongodb.net/posdb?retryWrites=true&w=majority
```

---

## 🧪 Testing en Producción

### Checklist Pre-Deploy

- [ ] Variables de entorno configuradas
- [ ] JWT_SECRET cambiado y seguro
- [ ] MongoDB Atlas IP whitelist actualizada
- [ ] CORS configurado con dominio correcto
- [ ] Build local funciona: `npm run build && npm run preview`
- [ ] No hay errores en consola
- [ ] Todas las rutas responden correctamente

### Verificación Post-Deploy

```bash
# Backend
curl https://tu-backend.onrender.com/api/products
# Debe retornar 401 (no autorizado) - OK

# Frontend
curl https://tu-app.vercel.app
# Debe retornar HTML - OK
```

### Monitoreo

**Render:**
- Dashboard → Logs (ver logs en tiempo real)
- Metrics → CPU, Memory, Bandwidth

**Vercel:**
- Analytics → Visitors, Page Views
- Speed Insights → Core Web Vitals

---

## 🔄 CI/CD Automático

### GitHub Actions (opcional)

Crear `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Deploy to Render
        run: |
          # Render auto-deploys on push
          echo "Backend auto-deployed by Render"

  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Deploy to Vercel
        run: |
          # Vercel auto-deploys on push
          echo "Frontend auto-deployed by Vercel"
```

---

## 📊 Performance Tips

### Backend

```javascript
// server.js - Habilitar compresión
const compression = require('compression');
app.use(compression());

// Caché de respuestas
const apicache = require('apicache');
let cache = apicache.middleware;
app.use('/api/products', cache('5 minutes'));
```

### Frontend

```javascript
// vite.config.js - Optimización de build
export default {
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'ui-vendor': ['lucide-react', 'react-hot-toast'],
          'chart-vendor': ['recharts']
        }
      }
    }
  }
}
```

---

## 🐛 Troubleshooting Deployment

### Error: "Application failed to respond"

**Causa:** Backend no está escuchando en el puerto correcto

**Solución:**
```javascript
const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server on port ${PORT}`);
});
```

### Error: "CORS policy blocked"

**Solución:**
```javascript
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
```

### Error: "MongoNetworkError"

**Solución:** Verificar IP whitelist en MongoDB Atlas

### Build de Electron falla

**Solución:**
```bash
# Limpiar caché
rm -rf node_modules dist dist-electron
npm install
npm run build
npm run electron:build
```

---

## 📝 Notas Finales

- **Backups:** MongoDB Atlas hace backups automáticos (configurar retención)
- **SSL:** Render y Vercel proveen HTTPS automático
- **Dominio custom:** Configurar en Vercel/Render settings
- **Updates:** Auto-deploy en push a `main` branch
- **Rollback:** Vercel permite rollback a deployments anteriores

---

**¿Necesitas ayuda?** Contacta al equipo de desarrollo.

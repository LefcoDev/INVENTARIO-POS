#!/bin/bash
# deploy.sh - Script rápido para preparar deployment

echo "🚀 Preparando Sistema POS para Deployment"
echo "========================================="
echo ""

# Colores
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 1. Validar sistema
echo -e "${BLUE}1/6${NC} Validando sistema..."
bash validate.sh
if [ $? -ne 0 ]; then
  echo -e "${YELLOW}⚠️  Validación falló. Corrige errores antes de continuar.${NC}"
  exit 1
fi

echo ""
echo -e "${BLUE}2/6${NC} Instalando dependencias del backend..."
cd backend
if [ ! -d "node_modules" ]; then
  npm install
  echo -e "${GREEN}✓${NC} Dependencias backend instaladas"
else
  echo -e "${GREEN}✓${NC} Dependencias backend ya instaladas"
fi
cd ..

echo ""
echo -e "${BLUE}3/6${NC} Instalando dependencias del frontend..."
cd frontend
if [ ! -d "node_modules" ]; then
  npm install
  echo -e "${GREEN}✓${NC} Dependencias frontend instaladas"
else
  echo -e "${GREEN}✓${NC} Dependencias frontend ya instaladas"
fi
cd ..

echo ""
echo -e "${BLUE}4/6${NC} Formateando código..."
cd backend && npm run format 2>/dev/null || echo "Prettier no disponible"
cd ../frontend && npm run format 2>/dev/null || echo "Prettier no disponible"
cd ..
echo -e "${GREEN}✓${NC} Código formateado"

echo ""
echo -e "${BLUE}5/6${NC} Ejecutando linter..."
cd backend && npm run lint 2>/dev/null || echo "ESLint warnings (revisar después)"
cd ../frontend && npm run lint 2>/dev/null || echo "ESLint warnings (revisar después)"
cd ..
echo -e "${GREEN}✓${NC} Linter ejecutado"

echo ""
echo -e "${BLUE}6/6${NC} Construyendo frontend..."
cd frontend
npm run build
if [ $? -eq 0 ]; then
  echo -e "${GREEN}✓${NC} Build exitoso en frontend/dist"
else
  echo -e "${YELLOW}⚠️  Build falló${NC}"
  exit 1
fi
cd ..

echo ""
echo "========================================="
echo -e "${GREEN}✅ Sistema listo para deployment${NC}"
echo "========================================="
echo ""
echo "📦 Archivos para subir:"
echo "  • backend/ (todo el directorio)"
echo "  • frontend/dist/ (build de producción)"
echo ""
echo "🌐 Próximos pasos:"
echo "  1. Configurar variables de entorno en servidor"
echo "  2. Subir backend a Render/Railway"
echo "  3. Subir frontend/dist a Vercel/Netlify"
echo "  4. Configurar MongoDB Atlas IP whitelist"
echo "  5. Actualizar CORS_ORIGIN en backend"
echo ""
echo "📖 Ver DEPLOYMENT.md para instrucciones detalladas"

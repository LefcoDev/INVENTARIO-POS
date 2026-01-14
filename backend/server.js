require('dotenv').config();

const validateEnv = require('./utils/validateEnv');
validateEnv();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const initDatabase = require('./utils/initDatabase');
const errorHandler = require('./middleware/errorHandler');
const logger = require('./utils/logger');
const http = require('http');
const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');

// Importar rutas
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const saleRoutes = require('./routes/sales');
const categoryRoutes = require('./routes/categories');
const reportRoutes = require('./routes/reports');
const cashRegisterRoutes = require('./routes/cashRegister');
const expenseRoutes = require('./routes/expenseRoutes');
const returnRoutes = require('./routes/returnRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const purchaseRoutes = require('./routes/purchaseRoutes');
const purchaseOrderRoutes = require('./routes/purchaseOrders');
const businessSettingsRoutes = require('./routes/businessSettingsRoutes');
const licenseRoutes = require('./routes/license');
const tenantRoutes = require('./routes/tenants');

// Conectar a la base de datos
connectDB().then(() => {
  // Inicializar colecciones e índices
  initDatabase().catch(err => {
    logger.error('Error en inicialización de BD:', err);
  });
});

const app = express();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: 'Demasiados intentos de login, intente en 15 minutos' },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
});

const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 500, // Aumentado para desarrollo
  message: { message: 'Demasiadas solicitudes, intente más tarde' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Excluir endpoints de solo lectura que son seguros
    return req.method === 'GET' && (
      req.path.includes('/products/low-stock') ||
      req.path.includes('/business-settings') ||
      req.path.includes('/categories')
    );
  }
});

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false
}));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Servir archivos estáticos (uploads)
app.use('/uploads', express.static('uploads'));

// Rutas
app.get('/', (req, res) => {
  res.json({ message: 'API POS Sistema Chile - v1.0.0' });
});

app.use('/api/auth/login', loginLimiter);
app.use('/api', apiLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/license', licenseRoutes);
app.use('/api/tenants', tenantRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/cash-register', cashRegisterRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/returns', returnRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/business-settings', businessSettingsRoutes);

// Manejador de errores
app.use(errorHandler);

const server = http.createServer(app);

// Configurar Socket.IO con CORS
const io = socketIO(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware de autenticación para sockets
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Token no proporcionado'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await require('./models/User').findById(decoded.id).select('-password -securityPassword');
    
    if (!user) {
      return next(new Error('Usuario no encontrado'));
    }

    socket.userId = user._id;
    socket.userRole = user.role;
    socket.userName = user.name;
    
    next();
  } catch (error) {
    next(new Error('Token inválido'));
  }
});

// Manejo de conexiones
io.on('connection', (socket) => {
  logger.info('Usuario conectado via socket', { 
    userId: socket.userId, 
    userName: socket.userName,
    role: socket.userRole 
  });

  // Unir al usuario a su sala específica
  socket.join(`user:${socket.userId}`);
  
  // Unir a sala de rol (admin, employee, etc)
  socket.join(`role:${socket.userRole}`);
  
  // Sala general para todos
  socket.join('all');

  // Notificar a admins de nueva conexión
  if (socket.userRole !== 'admin') {
    io.to('role:admin').emit('user:connected', {
      userId: socket.userId,
      userName: socket.userName,
      role: socket.userRole,
      timestamp: new Date()
    });
  }

  // Manejar desconexión
  socket.on('disconnect', () => {
    logger.info('Usuario desconectado', { userId: socket.userId });
    
    if (socket.userRole !== 'admin') {
      io.to('role:admin').emit('user:disconnected', {
        userId: socket.userId,
        userName: socket.userName,
        timestamp: new Date()
      });
    }
  });

  // Evento de heartbeat para mantener conexión activa
  socket.on('ping', () => {
    socket.emit('pong');
  });
});

// Hacer io accesible globalmente en la app
app.set('io', io);

// Inicializar socketEvents
const socketEvents = require('./utils/socketEvents');
socketEvents.initialize(io);

logger.info('Socket.IO inicializado correctamente');

// Función para buscar puerto disponible
const findAvailablePort = (startPort, maxAttempts = 10) => {
  return new Promise((resolve, reject) => {
    let currentPort = startPort;
    let attempts = 0;

    const tryPort = () => {
      if (attempts >= maxAttempts) {
        return reject(new Error(`No se pudo encontrar un puerto disponible después de ${maxAttempts} intentos`));
      }

      const testServer = http.createServer();
      
      testServer.once('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          logger.warn(`Puerto ${currentPort} ocupado, intentando ${currentPort + 1}`);
          console.log(`⚠️  Puerto ${currentPort} ocupado, probando ${currentPort + 1}...`);
          currentPort++;
          attempts++;
          tryPort();
        } else {
          reject(err);
        }
      });

      testServer.once('listening', () => {
        testServer.close();
        resolve(currentPort);
      });

      testServer.listen(currentPort);
    };

    tryPort();
  });
};

const PORT = parseInt(process.env.PORT) || 5000;

// Buscar puerto disponible y levantar servidor
findAvailablePort(PORT)
  .then((availablePort) => {
    server.listen(availablePort, () => {
      logger.info(`Servidor corriendo en puerto ${availablePort}`);
      console.log(`🚀 Servidor corriendo en puerto ${availablePort}`);
      if (availablePort !== PORT) {
        console.log(`   Puerto original ${PORT} estaba ocupado`);
      }
    });
  })
  .catch((err) => {
    logger.error('Error al iniciar servidor:', err);
    console.error('❌ Error al iniciar servidor:', err.message);
    process.exit(1);
  });

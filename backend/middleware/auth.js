const jwt = require('jsonwebtoken');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Obtener token del header
      token = req.headers.authorization.split(' ')[1];

      // Verificar token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Agregar datos del usuario al request
      req.user = {
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        tenantId: decoded.tenantId || null
      };

      next();
    } catch (error) {
      console.error('Error de autenticación:', error.message);
      
      // Diferenciar entre token expirado y otros errores
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          message: 'Sesión expirada, por favor inicia sesión nuevamente',
          expired: true 
        });
      }
      
      return res.status(401).json({ 
        message: 'No autorizado, token inválido' 
      });
    }
  } else {
    return res.status(401).json({ 
      message: 'No autorizado, no hay token' 
    });
  }
};

// Middleware para validar roles
// Acepta array de roles permitidos
const validateRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        message: 'No autorizado, autenticación requerida' 
      });
    }

    // Superadmin tiene acceso a todo
    if (req.user.role === 'superadmin') {
      return next();
    }

    // Verificar si el rol del usuario está en la lista de roles permitidos
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'Acceso denegado. Permisos insuficientes.',
        requiredRoles: allowedRoles,
        userRole: req.user.role
      });
    }

    next();
  };
};

module.exports = { protect, validateRole };


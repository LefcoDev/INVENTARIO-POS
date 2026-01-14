const logger = require('../utils/logger');
const Tenant = require('../models/Tenant');

/**
 * Middleware para filtrar datos por tenant automáticamente
 * Se salta para superadmin
 */
const tenantFilter = async (req, res, next) => {
  // Superadmin puede ver todo
  if (req.user?.role === 'superadmin') {
    req.isSuperAdmin = true;
    return next();
  }

  // Usuario debe tener tenantId
  if (!req.user?.tenantId) {
    logger.warn('Usuario sin tenantId intentando acceder', {
      userId: req.user?.userId,
      email: req.user?.email,
      role: req.user?.role,
      path: req.path
    });
    
    return res.status(403).json({ 
      message: 'Usuario no asociado a ninguna empresa. Por favor contacte al administrador para que le asigne una empresa.',
      requireTenantSetup: true,
      debug: {
        userId: req.user?.userId,
        email: req.user?.email,
        role: req.user?.role
      }
    });
  }

  // Verificar que el tenant esté activo
  try {
    const tenant = await Tenant.findById(req.user.tenantId);
    
    if (!tenant) {
      logger.error('Tenant no encontrado', { tenantId: req.user.tenantId });
      return res.status(403).json({ 
        message: 'Empresa no encontrada. Contacte al administrador.'
      });
    }

    if (!tenant.isActive) {
      logger.warn('Usuario intentando acceder con tenant bloqueado', {
        userId: req.user?.userId,
        tenantId: req.user.tenantId,
        tenantName: tenant.name
      });
      
      return res.status(403).json({ 
        message: 'Su cuenta está bloqueada. Contacte al administrador del sistema.',
        accountBlocked: true
      });
    }
  } catch (error) {
    logger.error('Error verificando estado del tenant', { error: error.message });
    return res.status(500).json({ 
      message: 'Error verificando permisos'
    });
  }

  // Agregar tenantId al request para uso en controladores
  req.tenantId = req.user.tenantId;
  next();
};

/**
 * Middleware para agregar filtro de tenant a queries de Mongoose
 * Debe usarse después de protect y tenantFilter
 */
const applyTenantFilter = (model) => {
  return (req, res, next) => {
    if (!req.isSuperAdmin && req.tenantId) {
      // Modificar el query original para incluir tenantId
      const originalFind = model.find.bind(model);
      const originalFindOne = model.findOne.bind(model);
      const originalFindById = model.findById.bind(model);
      
      model.find = function(conditions, ...args) {
        if (!conditions) conditions = {};
        if (typeof conditions === 'object' && !conditions.tenantId) {
          conditions.tenantId = req.tenantId;
        }
        return originalFind(conditions, ...args);
      };
      
      model.findOne = function(conditions, ...args) {
        if (!conditions) conditions = {};
        if (typeof conditions === 'object' && !conditions.tenantId) {
          conditions.tenantId = req.tenantId;
        }
        return originalFindOne(conditions, ...args);
      };
      
      model.findById = function(id, ...args) {
        return originalFindOne({ _id: id, tenantId: req.tenantId }, ...args);
      };
    }
    next();
  };
};

module.exports = {
  tenantFilter,
  applyTenantFilter
};

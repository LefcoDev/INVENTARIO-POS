const LicenseConfig = require('../models/LicenseConfig');
const Tenant = require('../models/Tenant');
const logger = require('../utils/logger');

/**
 * Middleware para validar que un módulo/feature esté habilitado en la licencia del tenant
 * @param {string} featureName - Nombre del módulo a validar
 */
const validateFeature = (featureName) => {
  return async (req, res, next) => {
    try {
      // SuperAdmin tiene acceso a todo, no necesita validación de módulos
      if (req.user?.role === 'superadmin') {
        return next();
      }

      // Obtener el tenant del usuario
      if (!req.user?.tenantId) {
        logger.warn(`Usuario sin tenant intenta acceder a feature: ${featureName}`, {
          user: req.user?.email
        });
        return res.status(403).json({ 
          message: 'Usuario no asociado a ninguna empresa',
          feature: featureName 
        });
      }

      const tenant = await Tenant.findById(req.user.tenantId);
      
      if (!tenant) {
        logger.error(`Tenant no encontrado para usuario`, {
          tenantId: req.user.tenantId,
          user: req.user?.email
        });
        return res.status(403).json({ 
          message: 'Empresa no encontrada',
          feature: featureName 
        });
      }

      // Verificar si el tenant está activo
      if (!tenant.isActive) {
        logger.warn(`Tenant inactivo intenta acceder a feature`, {
          tenant: tenant.businessName,
          feature: featureName,
          user: req.user?.email
        });
        return res.status(403).json({ 
          message: 'La cuenta de su empresa está desactivada. Contacte al administrador.',
          feature: featureName 
        });
      }
      
      // Verificar si el módulo está habilitado para este tenant
      if (!tenant.isModuleEnabled(featureName)) {
        logger.warn(`Acceso denegado a módulo deshabilitado para tenant`, {
          tenant: tenant.businessName,
          feature: featureName,
          user: req.user?.email,
          ip: req.ip
        });
        
        return res.status(403).json({ 
          message: `El módulo "${tenant.modules[featureName]?.name || featureName}" no está disponible en su licencia. Contacte al proveedor para habilitarlo.`,
          feature: featureName,
          enabled: false
        });
      }
      
      // Módulo habilitado para este tenant, continuar
      req.tenant = tenant;
      next();
      
    } catch (error) {
      logger.error('Error al validar feature', { 
        error: error.message, 
        feature: featureName,
        user: req.user?.email
      });
      
      return res.status(500).json({ 
        message: 'Error al validar permisos de la licencia',
        error: error.message 
      });
    }
  };
};

/**
 * Middleware para verificar que el usuario sea superadmin
 */
const requireSuperAdmin = (req, res, next) => {
  if (req.user?.role !== 'superadmin') {
    logger.warn('Intento de acceso no autorizado a ruta de superadmin', {
      user: req.user?.email,
      role: req.user?.role,
      path: req.path
    });
    
    return res.status(403).json({ 
      message: 'Acceso denegado. Solo superadministradores.' 
    });
  }
  
  next();
};

module.exports = {
  validateFeature,
  requireSuperAdmin
};

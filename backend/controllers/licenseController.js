const LicenseConfig = require('../models/LicenseConfig');
const logger = require('../utils/logger');

// @desc    Obtener configuración de licencia activa
// @route   GET /api/license
// @access  Private
const getLicenseConfig = async (req, res) => {
  try {
    const license = await LicenseConfig.getActiveLicense();
    
    // Ocultar información sensible para usuarios no superadmin
    const licenseData = license.toObject();
    if (req.user.role !== 'superadmin') {
      delete licenseData.licenseKey;
      delete licenseData.installedBy;
      delete licenseData.notes;
    }
    
    res.json(licenseData);
  } catch (error) {
    logger.error('Error al obtener configuración de licencia', { error: error.message });
    res.status(500).json({ 
      message: 'Error al obtener configuración de licencia',
      error: error.message 
    });
  }
};

// @desc    Actualizar configuración de licencia
// @route   PUT /api/license
// @access  Private (SuperAdmin only)
const updateLicenseConfig = async (req, res) => {
  try {
    const { modules, clientName, expiresAt, notes } = req.body;
    
    const license = await LicenseConfig.getActiveLicense();
    
    // Actualizar módulos
    if (modules) {
      Object.keys(modules).forEach(moduleName => {
        if (license.modules[moduleName] && typeof modules[moduleName].enabled === 'boolean') {
          license.modules[moduleName].enabled = modules[moduleName].enabled;
          
          logger.info('Módulo actualizado', {
            module: moduleName,
            enabled: modules[moduleName].enabled,
            updatedBy: req.user.email
          });
        }
      });
    }
    
    // Actualizar otros campos
    if (clientName !== undefined) license.clientName = clientName;
    if (expiresAt !== undefined) license.expiresAt = expiresAt;
    if (notes !== undefined) license.notes = notes;
    
    await license.save();
    
    logger.info('Configuración de licencia actualizada', {
      updatedBy: req.user.email,
      licenseKey: license.licenseKey
    });
    
    res.json({ 
      message: 'Configuración actualizada exitosamente',
      license 
    });
  } catch (error) {
    logger.error('Error al actualizar configuración de licencia', { error: error.message });
    res.status(500).json({ 
      message: 'Error al actualizar configuración',
      error: error.message 
    });
  }
};

// @desc    Regenerar clave de licencia
// @route   POST /api/license/regenerate-key
// @access  Private (SuperAdmin only)
const regenerateLicenseKey = async (req, res) => {
  try {
    const license = await LicenseConfig.getActiveLicense();
    
    const oldKey = license.licenseKey;
    license.licenseKey = undefined; // Forzar regeneración
    await license.save();
    
    logger.warn('Clave de licencia regenerada', {
      oldKey,
      newKey: license.licenseKey,
      regeneratedBy: req.user.email
    });
    
    res.json({ 
      message: 'Clave de licencia regenerada',
      licenseKey: license.licenseKey 
    });
  } catch (error) {
    logger.error('Error al regenerar clave de licencia', { error: error.message });
    res.status(500).json({ 
      message: 'Error al regenerar clave',
      error: error.message 
    });
  }
};

// @desc    Verificar estado de un módulo específico
// @route   GET /api/license/module/:moduleName
// @access  Private
const checkModuleStatus = async (req, res) => {
  try {
    const { moduleName } = req.params;
    const license = await LicenseConfig.getActiveLicense();
    
    const module = license.modules[moduleName];
    
    if (!module) {
      return res.status(404).json({ 
        message: 'Módulo no encontrado',
        moduleName 
      });
    }
    
    res.json({
      moduleName,
      name: module.name,
      description: module.description,
      enabled: module.enabled,
      licenseExpired: license.expiresAt && new Date() > license.expiresAt
    });
  } catch (error) {
    logger.error('Error al verificar módulo', { error: error.message });
    res.status(500).json({ 
      message: 'Error al verificar módulo',
      error: error.message 
    });
  }
};

// @desc    Obtener lista de módulos habilitados
// @route   GET /api/license/enabled-modules
// @access  Private
const getEnabledModules = async (req, res) => {
  try {
    const license = await LicenseConfig.getActiveLicense();
    
    const enabledModules = {};
    Object.keys(license.modules).forEach(key => {
      enabledModules[key] = {
        name: license.modules[key].name,
        enabled: license.modules[key].enabled
      };
    });
    
    res.json({
      modules: enabledModules,
      expired: license.expiresAt && new Date() > license.expiresAt
    });
  } catch (error) {
    logger.error('Error al obtener módulos habilitados', { error: error.message });
    res.status(500).json({ 
      message: 'Error al obtener módulos',
      error: error.message 
    });
  }
};

module.exports = {
  getLicenseConfig,
  updateLicenseConfig,
  regenerateLicenseKey,
  checkModuleStatus,
  getEnabledModules
};

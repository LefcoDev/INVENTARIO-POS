const User = require('../models/User');
const Tenant = require('../models/Tenant');
const bcrypt = require('bcryptjs');
const logger = require('../utils/logger');

// Función para generar licenseKey única
const generateLicenseKey = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const segments = 4;
  const segmentLength = 4;
  
  let key = '';
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < segmentLength; j++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (i < segments - 1) key += '-';
  }
  
  return key;
};

// @desc    Crear usuario admin del cliente con su tenant
// @route   POST /api/license/create-admin
// @access  Private (SuperAdmin only)
const createClientAdmin = async (req, res) => {
  try {
    const { 
      name, fullName, email, password, businessName, rut, phone, address, city, notes,
      modules // Recibir los módulos seleccionados
    } = req.body;

    // Validar campos requeridos
    if (!name || !email || !password || !businessName) {
      return res.status(400).json({ 
        message: 'Nombre, email, contraseña y nombre de empresa son obligatorios' 
      });
    }

    // Validar formato de email
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        message: 'Email inválido' 
      });
    }

    // Validar longitud de contraseña
    if (password.length < 6) {
      return res.status(400).json({ 
        message: 'La contraseña debe tener al menos 6 caracteres' 
      });
    }

    // Verificar si el email ya existe
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        message: 'Ya existe un usuario con este email' 
      });
    }

    // Generar licenseKey única para el tenant
    let licenseKey;
    let licenseExists = true;
    while (licenseExists) {
      licenseKey = generateLicenseKey();
      const existingTenant = await Tenant.findOne({ licenseKey });
      licenseExists = !!existingTenant;
    }

    // Preparar datos del tenant
    const tenantData = {
      name: businessName,
      businessName,
      rut: rut || '',
      email,
      phone: phone || '',
      address: address || '',
      city: city || '',
      licenseKey,
      isActive: true,
      createdBy: req.user.userId,
      notes: notes || ''
    };

    // Si se enviaron módulos personalizados, aplicarlos
    if (modules && typeof modules === 'object') {
      tenantData.modules = {};
      
      // Lista de módulos válidos
      const validModules = [
        'inventory', 'purchase_orders', 'returns', 'advanced_reports', 
        'expenses', 'suppliers', 'multiple_users', 'barcode_scanner', 'sales'
      ];

      validModules.forEach(moduleName => {
        if (modules[moduleName] !== undefined) {
          // Guardar el módulo completo (enabled, name, description)
          tenantData.modules[moduleName] = {
            enabled: Boolean(modules[moduleName].enabled),
            name: modules[moduleName].name || '',
            description: modules[moduleName].description || ''
          };
        }
      });
    }

    // Crear el tenant
    const tenant = await Tenant.create(tenantData);

    // Hashear contraseña
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Crear usuario admin asociado al tenant
    const adminUser = await User.create({
      name,
      fullName: fullName || name,
      email,
      password: hashedPassword,
      role: 'admin',
      tenantId: tenant._id,
      isActive: true,
      panels: [] // Admin tiene acceso a todo
    });

    // Actualizar tenant con el primaryAdmin
    tenant.primaryAdmin = adminUser._id;
    await tenant.save();

    logger.info('Tenant y usuario admin creados', {
      tenantId: tenant._id,
      tenantName: tenant.name,
      licenseKey: tenant.licenseKey,
      adminEmail: adminUser.email,
      createdBy: req.user.email
    });

    // Respuesta
    const response = {
      message: 'Cliente y usuario admin creados exitosamente',
      tenant: {
        id: tenant._id,
        name: tenant.name,
        businessName: tenant.businessName,
        rut: tenant.rut,
        email: tenant.email,
        licenseKey: tenant.licenseKey,
        isActive: tenant.isActive,
        createdAt: tenant.createdAt
      },
      admin: {
        id: adminUser._id,
        name: adminUser.name,
        fullName: adminUser.fullName,
        email: adminUser.email,
        role: adminUser.role,
        tenantId: adminUser.tenantId,
        createdAt: adminUser.createdAt
      }
    };

    res.status(201).json(response);

  } catch (error) {
    logger.error('Error al crear usuario admin del cliente', { 
      error: error.message,
      superadmin: req.user?.email 
    });
    
    res.status(500).json({ 
      message: 'Error al crear usuario admin',
      error: error.message 
    });
  }
};

module.exports = {
  createClientAdmin
};

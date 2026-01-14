const User = require('../models/User');
const Tenant = require('../models/Tenant');
const bcrypt = require('bcryptjs');
const generateToken = require('../utils/generateToken');

// @desc    Login de usuario
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validar campos
    if (!email || !password) {
      return res.status(400).json({ message: 'Por favor ingrese email y contraseña' });
    }

    // Buscar usuario
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    // Verificar si el usuario está activo
    if (!user.isActive) {
      return res.status(401).json({ message: 'Usuario desactivado' });
    }

    // Verificar si el tenant está activo (solo para usuarios con tenant)
    if (user.tenantId && user.role !== 'superadmin') {
      const tenant = await Tenant.findById(user.tenantId);
      
      if (!tenant) {
        return res.status(403).json({ 
          message: 'Empresa no encontrada. Contacte al administrador.' 
        });
      }

      if (!tenant.isActive) {
        return res.status(403).json({ 
          message: 'Su cuenta empresarial está bloqueada. Contacte al administrador del sistema.',
          accountBlocked: true
        });
      }
    }

    // Verificar contraseña
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    // Actualizar último login
    user.lastLogin = Date.now();
    await user.save();

    // Generar token con tenantId
    const token = generateToken(user._id, user.email, user.role, user.tenantId);

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        panels: user.panels || []
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor', error: error.message });
  }
};

// @desc    Registro de usuario (solo admin)
// @route   POST /api/auth/register
// @access  Private/Admin
const register = async (req, res) => {
  try {
    const { name, email, password, role, panels } = req.body;

    // Validar campos
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Por favor complete todos los campos' });
    }

    // Verificar si el usuario ya existe
    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({ message: 'El usuario ya existe' });
    }

    // Hashear password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Crear usuario
    const user = await User.create({
      name,
      fullName: name, // Usar name como fullName por defecto
      email,
      password: hashedPassword,
      role: role || 'cajero',
      panels: Array.isArray(panels) ? panels : []
    });

    res.status(201).json({
      message: 'Usuario creado exitosamente',
      userId: user._id
    });
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor', error: error.message });
  }
};

// @desc    Verificar token
// @route   GET /api/auth/verify
// @access  Private
const verify = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    // Obtener tenant con módulos si el usuario tiene uno
    let tenant = null;
    if (user.tenantId) {
      tenant = await Tenant.findById(user.tenantId).select('name businessName modules isActive');
    }

    res.json({
      valid: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        panels: user.panels || []
      },
      tenant: tenant ? {
        id: tenant._id,
        name: tenant.name,
        businessName: tenant.businessName,
        modules: tenant.modules,
        isActive: tenant.isActive
      } : null
    });
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor', error: error.message });
  }
};

// @desc    Listar usuarios (solo admin)
// @route   GET /api/auth/users
// @access  Private/Admin
const getUsers = async (req, res) => {
  try {
    let query = {};
    
    // Si no es superadmin, filtrar por tenantId
    if (!req.isSuperAdmin && req.tenantId) {
      query.tenantId = req.tenantId;
    }
    
    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor', error: error.message });
  }
};

// @desc    Actualizar usuario (solo admin)
// @route   PUT /api/auth/users/:id
// @access  Private/Admin
const updateUser = async (req, res) => {
  try {
    const { name, email, password, role, panels } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    user.name = name || user.name;
    user.email = email || user.email;
    user.role = role || user.role;
    if (panels) {
      user.panels = Array.isArray(panels) ? panels : user.panels;
    }

    if (password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
    }

    await user.save();
    res.json({ message: 'Usuario actualizado exitosamente', user });
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor', error: error.message });
  }
};

// @desc    Eliminar usuario (solo admin)
// @route   DELETE /api/auth/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    // Soft delete - desactivar en lugar de eliminar
    user.isActive = false;
    await user.save();

    res.json({ message: 'Usuario desactivado exitosamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor', error: error.message });
  }
};

// @desc    Configurar contraseña de seguridad
// @route   PUT /api/auth/security-password
// @access  Private
const setSecurityPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 4) {
      return res.status(400).json({ 
        message: 'La contraseña debe tener al menos 4 caracteres' 
      });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    // Hashear la contraseña de seguridad
    const salt = await bcrypt.genSalt(10);
    user.securityPassword = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ message: 'Contraseña de seguridad configurada exitosamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor', error: error.message });
  }
};

module.exports = {
  login,
  register,
  verify,
  getUsers,
  updateUser,
  deleteUser,
  setSecurityPassword
};

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('./models/User');
const connectDB = require('./config/db');
const logger = require('./utils/logger');

const createAdminUser = async () => {
  try {
    await connectDB();

    const email = process.env.ADMIN_EMAIL || 'admin@pos.com';
    
    // Verificar si ya existe un admin
    const existingAdmin = await User.findOne({ email });
    
    if (existingAdmin) {
      console.log('El usuario admin ya existe');
      logger.info('Intento de crear admin existente', { email });
      process.exit(0);
    }

    // Generar contraseñas seguras o usar las del entorno
    const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(16).toString('hex');
    const securityPassword = process.env.ADMIN_SECURITY_PASSWORD || crypto.randomBytes(8).toString('hex');

    // Hash de las contraseñas
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const hashedSecurityPassword = await bcrypt.hash(securityPassword, salt);

    // Crear usuario admin
    const admin = await User.create({
      name: 'Administrador',
      email,
      password: hashedPassword,
      securityPassword: hashedSecurityPassword,
      role: 'admin'
    });

    console.log('\n========================================');
    console.log('Usuario admin creado exitosamente');
    console.log('========================================');
    console.log(`Email: ${email}`);
    console.log(`Contraseña: ${password}`);
    console.log(`Contraseña de seguridad: ${securityPassword}`);
    console.log('========================================');
    console.log('IMPORTANTE: Guarda estas contraseñas en un lugar seguro');
    console.log('Cambia ambas contraseñas después del primer login');
    console.log('========================================\n');
    
    logger.info('Usuario admin creado', { email });
    process.exit(0);
  } catch (error) {
    logger.error('Error al crear usuario admin', { error: error.message });
    console.error('Error al crear usuario admin:', error.message);
    process.exit(1);
  }
};

createAdminUser();

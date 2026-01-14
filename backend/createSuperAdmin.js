require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const logger = require('./utils/logger');

const createSuperAdmin = async () => {
  try {
    // Conectar a MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Conectado a MongoDB');

    // Verificar si ya existe un superadmin
    const existingSuperAdmin = await User.findOne({ role: 'superadmin' });
    
    if (existingSuperAdmin) {
      console.log('⚠️  Ya existe un superusuario:');
      console.log(`   Email: ${existingSuperAdmin.email}`);
      console.log(`   Nombre: ${existingSuperAdmin.name}`);
      
      const readline = require('readline').createInterface({
        input: process.stdin,
        output: process.stdout
      });
      
      const answer = await new Promise(resolve => {
        readline.question('¿Deseas crear otro superadmin? (s/n): ', resolve);
      });
      
      readline.close();
      
      if (answer.toLowerCase() !== 's') {
        console.log('Operación cancelada');
        process.exit(0);
      }
    }

    // Datos del superadmin
    const superAdminData = {
      name: 'SuperAdmin',
      fullName: 'Super Administrador',
      email: 'superadmin@pos.com',
      password: 'Super@2026',
      role: 'superadmin',
      isActive: true,
      panels: [] // Tiene acceso a todo
    };

    // Hash de la contraseña
    const salt = await bcrypt.genSalt(10);
    superAdminData.password = await bcrypt.hash(superAdminData.password, salt);

    // Crear el superusuario
    const superAdmin = await User.create(superAdminData);

    console.log('\n✅ Superusuario creado exitosamente!\n');
    console.log('📋 Credenciales:');
    console.log('─────────────────────────────────────');
    console.log(`   Email:    ${superAdmin.email}`);
    console.log(`   Password: Super@2026`);
    console.log(`   Rol:      ${superAdmin.role}`);
    console.log('─────────────────────────────────────');
    console.log('\n⚠️  IMPORTANTE: Cambia la contraseña después del primer login\n');

    logger.info('Superusuario creado', {
      email: superAdmin.email,
      role: superAdmin.role
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Error al crear superusuario:', error.message);
    logger.error('Error al crear superusuario', { error: error.message });
    process.exit(1);
  }
};

// Ejecutar
createSuperAdmin();

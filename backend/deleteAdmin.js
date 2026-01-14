require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const connectDB = require('./config/db');

const deleteAdminUser = async () => {
  try {
    await connectDB();
    
    const email = process.env.ADMIN_EMAIL || 'admin@pos.com';
    const result = await User.deleteOne({ email });
    
    if (result.deletedCount > 0) {
      console.log(`✅ Usuario admin eliminado: ${email}`);
    } else {
      console.log('❌ No se encontró el usuario admin');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error al eliminar usuario admin:', error.message);
    process.exit(1);
  }
};

deleteAdminUser();

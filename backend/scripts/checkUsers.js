const mongoose = require('mongoose');
const User = require('../models/User');
const Tenant = require('../models/Tenant');
require('dotenv').config();

async function checkUsers() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Conectado a MongoDB');

    const users = await User.find({});
    console.log('\n=== USUARIOS EN LA BASE DE DATOS ===\n');
    
    for (const user of users) {
      console.log(`ID: ${user._id}`);
      console.log(`Nombre: ${user.name}`);
      console.log(`Email: ${user.email}`);
      console.log(`Role: ${user.role}`);
      console.log(`TenantId: ${user.tenantId || 'NO TIENE'}`);
      console.log(`Active: ${user.isActive}`);
      
      if (user.tenantId) {
        const tenant = await Tenant.findById(user.tenantId);
        if (tenant) {
          console.log(`Tenant: ${tenant.name} (${tenant.licenseKey})`);
        } else {
          console.log(`Tenant: NO ENCONTRADO (ID inválido)`);
        }
      }
      console.log('---');
    }

    const tenants = await Tenant.find({});
    console.log('\n=== TENANTS EN LA BASE DE DATOS ===\n');
    
    for (const tenant of tenants) {
      console.log(`ID: ${tenant._id}`);
      console.log(`Nombre: ${tenant.name}`);
      console.log(`License Key: ${tenant.licenseKey}`);
      console.log(`Active: ${tenant.isActive}`);
      console.log('---');
    }

    await mongoose.connection.close();
    console.log('\nConexión cerrada');
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkUsers();

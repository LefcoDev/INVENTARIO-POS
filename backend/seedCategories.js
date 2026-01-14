require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('./models/Category');
const connectDB = require('./config/db');

const categories = [
  { name: 'Abarrotes', description: 'Productos de consumo diario' },
  { name: 'Bebidas', description: 'Bebidas alcohólicas y no alcohólicas' },
  { name: 'Lácteos', description: 'Productos lácteos y derivados' },
  { name: 'Panadería', description: 'Pan y productos de panadería' },
  { name: 'Carnes', description: 'Carnes y embutidos' },
  { name: 'Frutas y Verduras', description: 'Productos frescos' },
  { name: 'Limpieza', description: 'Productos de limpieza del hogar' },
  { name: 'Higiene Personal', description: 'Productos de aseo personal' }
];

const seedCategories = async () => {
  try {
    await connectDB();

    // Eliminar categorías existentes
    await Category.deleteMany({});

    // Crear nuevas categorías
    await Category.insertMany(categories);

    console.log('✅ Categorías creadas exitosamente');
    console.log(`   Total: ${categories.length} categorías`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error al crear categorías:', error.message);
    process.exit(1);
  }
};

seedCategories();

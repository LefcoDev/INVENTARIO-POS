const mongoose = require('mongoose');
const logger = require('./logger');

// Importar todos los modelos
const User = require('../models/User');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Sale = require('../models/Sale');
const StockMovement = require('../models/StockMovement');
const CashRegister = require('../models/CashRegister');
const Expense = require('../models/Expense');
const Return = require('../models/Return');
const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseOrderAudit = require('../models/PurchaseOrderAudit');
const BusinessSettings = require('../models/BusinessSettings');

const initDatabase = async () => {
  try {
    logger.info('Verificando estructura de base de datos...');

    // Array de modelos a inicializar
    const models = [
      { name: 'User', model: User },
      { name: 'Product', model: Product },
      { name: 'Category', model: Category },
      { name: 'Sale', model: Sale },
      { name: 'StockMovement', model: StockMovement },
      { name: 'CashRegister', model: CashRegister },
      { name: 'Expense', model: Expense },
      { name: 'Return', model: Return },
      { name: 'Supplier', model: Supplier },
      { name: 'Purchase', model: Purchase },
      { name: 'PurchaseOrder', model: PurchaseOrder },
      { name: 'PurchaseOrderAudit', model: PurchaseOrderAudit },
      { name: 'BusinessSettings', model: BusinessSettings }
    ];

    let collectionsCreated = 0;
    let collectionsExisting = 0;

    for (const { name, model } of models) {
      try {
        // Verificar si la colección existe
        const collections = await mongoose.connection.db.listCollections({ name: model.collection.name }).toArray();
        
        if (collections.length === 0) {
          // La colección no existe, crearla
          await model.createCollection();
          logger.info(`✓ Colección ${name} creada`);
          collectionsCreated++;
        } else {
          // La colección ya existe, no tocar datos
          logger.info(`✓ Colección ${name} ya existe (datos preservados)`);
          collectionsExisting++;
        }

        // Siempre sincronizar índices (no afecta datos existentes)
        await model.syncIndexes();
        logger.info(`✓ Índices de ${name} verificados`);
        
      } catch (error) {
        if (error.code === 48) {
          // La colección ya existe
          logger.info(`✓ Colección ${name} ya existe (datos preservados)`);
          collectionsExisting++;
        } else {
          logger.warn(`Advertencia en ${name}:`, error.message);
        }
      }
    }

    logger.info('✅ Base de datos verificada correctamente');
    console.log('\n✅ Estructura de base de datos verificada');
    console.log(`   - Colecciones nuevas: ${collectionsCreated}`);
    console.log(`   - Colecciones existentes: ${collectionsExisting}`);
    console.log(`   - Total: ${models.length}\n`);

  } catch (error) {
    logger.error('Error al verificar base de datos:', error);
    console.error('❌ Error al verificar base de datos:', error.message);
    // No lanzar error para que el servidor siga funcionando
  }
};

module.exports = initDatabase;

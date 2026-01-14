const logger = require('./logger');

const required = [
  'MONGO_URI',
  'JWT_SECRET',
  'PORT'
];

const validateEnv = () => {
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    logger.error('Faltan variables de entorno obligatorias', { missing });
    console.error('\nERROR: Faltan variables de entorno obligatorias:');
    missing.forEach(key => console.error(`  - ${key}`));
    console.error('\nCrea un archivo .env basado en .env.example\n');
    process.exit(1);
  }
  
  if (process.env.JWT_SECRET.length < 32) {
    logger.error('JWT_SECRET debe tener al menos 32 caracteres');
    console.error('\nERROR: JWT_SECRET debe tener al menos 32 caracteres');
    console.error('Genera uno seguro con: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"\n');
    process.exit(1);
  }
  
  logger.info('Variables de entorno validadas correctamente');
};

module.exports = validateEnv;

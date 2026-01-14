const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const cron = require('node-cron');

const MONGO_URI = process.env.MONGO_URI;
const BACKUP_DIR = path.join(__dirname, '../backups');

if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

const backup = () => {
  const timestamp = new Date().toISOString().split('T')[0];
  const backupPath = path.join(BACKUP_DIR, `backup-${timestamp}`);
  
  console.log(`Iniciando backup en: ${backupPath}`);
  
  const command = `mongodump --uri="${MONGO_URI}" --out="${backupPath}"`;
  
  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error('Error al realizar backup:', error.message);
      return;
    }
    if (stderr) {
      console.error('Advertencia en backup:', stderr);
    }
    console.log('Backup completado exitosamente:', backupPath);
    
    cleanOldBackups();
  });
};

const cleanOldBackups = () => {
  const RETENTION_DAYS = 30;
  const now = Date.now();
  
  fs.readdir(BACKUP_DIR, (err, files) => {
    if (err) {
      console.error('Error al limpiar backups antiguos:', err);
      return;
    }
    
    files.forEach(file => {
      const filePath = path.join(BACKUP_DIR, file);
      fs.stat(filePath, (err, stats) => {
        if (err) return;
        
        const fileAge = (now - stats.mtime.getTime()) / (1000 * 60 * 60 * 24);
        
        if (fileAge > RETENTION_DAYS) {
          fs.rm(filePath, { recursive: true, force: true }, (err) => {
            if (err) {
              console.error(`Error al eliminar backup antiguo ${file}:`, err);
            } else {
              console.log(`Backup antiguo eliminado: ${file}`);
            }
          });
        }
      });
    });
  });
};

const scheduleBackup = () => {
  cron.schedule('0 3 * * *', () => {
    console.log('Ejecutando backup programado...');
    backup();
  });
  
  console.log('Sistema de backup programado: diariamente a las 3:00 AM');
};

if (require.main === module) {
  console.log('Ejecutando backup manual...');
  backup();
} else {
  scheduleBackup();
}

module.exports = { backup, scheduleBackup };

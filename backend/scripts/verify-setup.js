/**
 * Script de verificación pre-arranque
 * Verifica la configuración sin arrancar el servidor
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');

console.log('🔍 Verificando configuración del backend...\n');

let hasErrors = false;

// 1. Verificar variables de entorno requeridas
console.log('📋 Variables de entorno:');
const requiredEnvVars = [
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
  'JWT_SECRET',
  'PORT'
];

requiredEnvVars.forEach(varName => {
  if (process.env[varName]) {
    const value = varName.includes('PASSWORD') || varName.includes('SECRET')
      ? '***' 
      : process.env[varName];
    console.log(`   ✅ ${varName} = ${value}`);
  } else {
    console.log(`   ❌ ${varName} - NO CONFIGURADA`);
    hasErrors = true;
  }
});

// 2. Verificar archivos requeridos
console.log('\n📁 Archivos del backend:');
const requiredFiles = [
  'src/server.js',
  'src/config/database.js',
  'src/routes/stats.js',
  'src/routes/leaderboard.js',
  'src/controllers/statsController.js',
  'src/controllers/leaderboardController.js',
  'package.json'
];

requiredFiles.forEach(filePath => {
  const fullPath = path.join(__dirname, '..', filePath);
  if (fs.existsSync(fullPath)) {
    console.log(`   ✅ ${filePath}`);
  } else {
    console.log(`   ❌ ${filePath} - NO EXISTE`);
    hasErrors = true;
  }
});

// 3. Verificar sintaxis de archivos principales
console.log('\n🔧 Verificando sintaxis:');
try {
  require('../src/config/database');
  console.log('   ✅ database.js');
} catch (e) {
  console.log(`   ❌ database.js - ${e.message}`);
  hasErrors = true;
}

try {
  require('../src/routes/stats');
  console.log('   ✅ stats.js');
} catch (e) {
  console.log(`   ❌ stats.js - ${e.message}`);
  hasErrors = true;
}

try {
  require('../src/routes/leaderboard');
  console.log('   ✅ leaderboard.js');
} catch (e) {
  console.log(`   ❌ leaderboard.js - ${e.message}`);
  hasErrors = true;
}

// 4. Verificar node_modules
console.log('\n📦 Dependencias:');
const requiredModules = [
  'express',
  'mysql2',
  'cors',
  'dotenv',
  'helmet',
  'compression'
];

requiredModules.forEach(moduleName => {
  try {
    require.resolve(moduleName);
    console.log(`   ✅ ${moduleName}`);
  } catch (e) {
    console.log(`   ❌ ${moduleName} - NO INSTALADO`);
    hasErrors = true;
  }
});

// 5. Resumen
console.log('\n' + '='.repeat(50));
if (hasErrors) {
  console.log('❌ Se encontraron errores en la configuración');
  console.log('\n💡 Soluciones:');
  console.log('   - Verifica el archivo .env');
  console.log('   - Ejecuta: npm install');
  console.log('   - Revisa que todos los archivos existan\n');
  process.exit(1);
} else {
  console.log('✅ Toda la configuración es correcta');
  console.log('\n💡 Siguiente paso:');
  console.log('   npm run dev\n');
  console.log('Luego prueba:');
  console.log('   http://localhost:' + (process.env.PORT || 3000) + '/health');
  console.log('   http://localhost:' + (process.env.PORT || 3000) + '/api/leaderboard\n');
}

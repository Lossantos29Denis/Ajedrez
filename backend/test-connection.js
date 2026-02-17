/**
 * Script de prueba de conexión a MySQL
 * Ejecutar con: node test-connection.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'chess_stats',
};

async function testConnection() {
  console.log('🔍 Probando conexión a MySQL...\n');
  console.log('📋 Configuración:');
  console.log(`   Host: ${dbConfig.host}`);
  console.log(`   Puerto: ${dbConfig.port}`);
  console.log(`   Usuario: ${dbConfig.user}`);
  console.log(`   Base de datos: ${dbConfig.database}`);
  console.log(`   Password: ${'*'.repeat(dbConfig.password.length)}\n`);

  let connection;

  try {
    // Intentar conectar
    console.log('⏳ Conectando...');
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ Conexión exitosa!\n');

    // Verificar la versión de MySQL
    const [versionRows] = await connection.execute('SELECT VERSION() as version');
    console.log(`📦 Versión MySQL: ${versionRows[0].version}`);

    // Verificar que existe la base de datos
    const [dbRows] = await connection.execute(
      'SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?',
      [dbConfig.database]
    );
    
    if (dbRows.length === 0) {
      console.log(`❌ La base de datos '${dbConfig.database}' no existe`);
      console.log('💡 Ejecuta primero backend/database/setup.sql');
      return;
    }
    console.log(`✅ Base de datos '${dbConfig.database}' existe\n`);

    // Verificar tablas
    console.log('📊 Verificando tablas...');
    const [tableRows] = await connection.execute(
      'SHOW TABLES FROM ' + dbConfig.database
    );
    
    if (tableRows.length === 0) {
      console.log('❌ No hay tablas en la base de datos');
      console.log('💡 Ejecuta primero backend/database/setup.sql');
      return;
    }

    console.log(`✅ Encontradas ${tableRows.length} tablas:`);
    tableRows.forEach(row => {
      const tableName = Object.values(row)[0];
      console.log(`   - ${tableName}`);
    });

    // Verificar stored procedures
    console.log('\n📋 Verificando stored procedures...');
    const [procRows] = await connection.execute(
      "SHOW PROCEDURE STATUS WHERE Db = ?",
      [dbConfig.database]
    );
    
    if (procRows.length === 0) {
      console.log('⚠️  No hay stored procedures');
    } else {
      console.log(`✅ Encontrados ${procRows.length} procedimientos:`);
      procRows.forEach(proc => {
        console.log(`   - ${proc.Name}`);
      });
    }

    // Verificar vistas
    console.log('\n👁️  Verificando vistas...');
    const [viewRows] = await connection.execute(
      "SHOW FULL TABLES IN " + dbConfig.database + " WHERE TABLE_TYPE = 'VIEW'"
    );
    
    if (viewRows.length === 0) {
      console.log('⚠️  No hay vistas (opcional, se crean con create_read_user.sql)');
    } else {
      console.log(`✅ Encontradas ${viewRows.length} vistas:`);
      viewRows.forEach(row => {
        const viewName = Object.values(row)[0];
        console.log(`   - ${viewName}`);
      });
    }

    console.log('\n✅ ¡Prueba de conexión completada exitosamente!');
    console.log('💡 Puedes arrancar el backend con: npm run dev\n');

  } catch (error) {
    console.error('\n❌ Error de conexión:\n');
    
    if (error.code === 'ENOTFOUND') {
      console.error(`   No se pudo resolver el host: ${dbConfig.host}`);
      console.error('   💡 Verifica que el host es correcto y accesible desde esta red');
    } else if (error.code === 'ECONNREFUSED') {
      console.error(`   Conexión rechazada a ${dbConfig.host}:${dbConfig.port}`);
      console.error('   💡 Verifica que MySQL está corriendo y el puerto es correcto');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error(`   Acceso denegado para usuario '${dbConfig.user}'`);
      console.error('   💡 Verifica usuario y contraseña en el archivo .env');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error(`   Base de datos '${dbConfig.database}' no existe`);
      console.error('   💡 Ejecuta primero backend/database/setup.sql');
    } else {
      console.error(`   Código: ${error.code}`);
      console.error(`   Mensaje: ${error.message}`);
    }
    
    console.error('\n📋 Pasos para solucionar:');
    console.error('   1. Verifica que MySQL está corriendo en el servidor');
    console.error('   2. Confirma las credenciales en backend/.env');
    console.error('   3. Verifica que el firewall permite conexiones al puerto 3306');
    console.error('   4. Ejecuta backend/database/setup.sql si no lo has hecho\n');
    
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Ejecutar prueba
testConnection();

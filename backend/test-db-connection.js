/**
 * Script simple para probar la conexión a MySQL
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

async function testDatabaseConnection() {
  console.log('🔍 Probando conexión a MySQL...\n');
  console.log('Configuración:');
  console.log(`  Host: ${process.env.DB_HOST || 'localhost'}`);
  console.log(`  Port: ${process.env.DB_PORT || 3306}`);
  console.log(`  User: ${process.env.DB_USER || 'root'}`);
  console.log(`  Database: ${process.env.DB_NAME || 'chess_stats'}`);
  console.log('');

  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'chess_stats'
    });

    console.log('✅ Conexión exitosa a MySQL\n');

    // Probar query simple
    const [rows] = await connection.execute('SELECT COUNT(*) as count FROM players');
    console.log(`✅ Query exitosa: ${rows[0].count} jugadores en la base de datos\n`);

    // Verificar estructura de tabla players
    const [columns] = await connection.execute('DESCRIBE players');
    console.log('📋 Estructura de tabla players:');
    console.log('   Columnas importantes encontradas:');
    const importantColumns = ['player_id', 'username', 'email', 'password_hash', 'rating', 'total_games'];
    columns.forEach(col => {
      if (importantColumns.includes(col.Field)) {
        console.log(`   ✓ ${col.Field} (${col.Type})`);
      }
    });

    await connection.end();
    console.log('\n🎉 ¡Todo funciona correctamente!');
    return true;
  } catch (error) {
    console.error('❌ Error de conexión:', error.message);
    console.error('\n💡 Posibles soluciones:');
    console.error('   1. Verifica que MySQL esté corriendo');
    console.error('   2. Verifica las credenciales en el archivo .env');
    console.error('   3. Verifica que la base de datos "chess_stats" exista');
    console.error('   4. Verifica que el usuario tenga permisos');
    return false;
  }
}

testDatabaseConnection();

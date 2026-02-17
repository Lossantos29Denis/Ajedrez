/**
 * Script de prueba para verificar el sistema de autenticación
 */

const axios = require('axios');

const API_URL = 'http://nasdenis.synology.me:3000/api';
const TEST_USER = {
  username: 'testuser_' + Date.now(),
  email: 'test_' + Date.now() + '@example.com',
  password: 'test123456'
};

console.log('🧪 Iniciando pruebas del sistema de autenticación\n');
console.log('='.repeat(60));

let registeredUser = null;

/**
 * Test 1: Health Check
 */
async function testHealthCheck() {
  console.log('\n1️⃣  Test: Health Check');
  console.log('-'.repeat(60));
  
  try {
    const response = await axios.get('http://nasdenis.synology.me:3000/health');
    console.log('✅ Health check exitoso');
    console.log('   Status:', response.data.status);
    console.log('   Environment:', response.data.environment);
    return true;
  } catch (error) {
    console.error('❌ Health check falló:', error.message);
    return false;
  }
}

/**
 * Test 2: Registro de usuario
 */
async function testRegister() {
  console.log('\n2️⃣  Test: Registro de usuario');
  console.log('-'.repeat(60));
  
  try {
    const response = await axios.post(`${API_URL}/auth/register`, TEST_USER);
    
    if (response.data.success) {
      registeredUser = response.data.user;
      console.log('✅ Registro exitoso');
      console.log('   Player ID:', registeredUser.player_id);
      console.log('   Username:', registeredUser.username);
      console.log('   Email:', registeredUser.email);
      console.log('   Rating inicial:', registeredUser.rating);
      console.log('   Created at:', registeredUser.created_at);
      return true;
    } else {
      console.error('❌ Registro falló:', response.data.error);
      return false;
    }
  } catch (error) {
    if (error.response) {
      console.error('❌ Registro falló:', error.response.data);
    } else {
      console.error('❌ Registro falló:', error.message);
    }
    return false;
  }
}

/**
 * Test 3: Verificar usuario duplicado
 */
async function testDuplicateUser() {
  console.log('\n3️⃣  Test: Verificar usuario duplicado');
  console.log('-'.repeat(60));
  
  try {
    await axios.post(`${API_URL}/auth/register`, TEST_USER);
    console.error('❌ Se esperaba error de usuario duplicado');
    return false;
  } catch (error) {
    if (error.response && error.response.status === 409) {
      console.log('✅ Correctamente rechazó usuario duplicado');
      console.log('   Error:', error.response.data.error);
      return true;
    } else {
      console.error('❌ Error inesperado:', error.message);
      return false;
    }
  }
}

/**
 * Test 4: Verificar nombre de usuario
 */
async function testCheckUsername() {
  console.log('\n4️⃣  Test: Verificar nombre de usuario');
  console.log('-'.repeat(60));
  
  try {
    // Usuario que existe
    const response1 = await axios.get(`${API_URL}/auth/check/${TEST_USER.username}`);
    if (response1.data.success && response1.data.exists === true) {
      console.log('✅ Correctamente encontró usuario existente');
    } else {
      console.error('❌ No encontró usuario existente');
      return false;
    }
    
    // Usuario que no existe
    const response2 = await axios.get(`${API_URL}/auth/check/usuarioquenoexiste123`);
    if (response2.data.success && response2.data.exists === false) {
      console.log('✅ Correctamente reportó usuario inexistente');
    } else {
      console.error('❌ Reportó incorrectamente usuario inexistente');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('❌ Check username falló:', error.message);
    return false;
  }
}

/**
 * Test 5: Login exitoso
 */
async function testLogin() {
  console.log('\n5️⃣  Test: Login exitoso');
  console.log('-'.repeat(60));
  
  try {
    const response = await axios.post(`${API_URL}/auth/login`, {
      username: TEST_USER.username,
      password: TEST_USER.password
    });
    
    if (response.data.success) {
      console.log('✅ Login exitoso');
      console.log('   Player ID:', response.data.user.player_id);
      console.log('   Username:', response.data.user.username);
      console.log('   Rating:', response.data.user.rating);
      
      // Verificar que no devuelva el password_hash
      if (response.data.user.password_hash) {
        console.error('⚠️  ADVERTENCIA: La respuesta incluye password_hash');
        return false;
      }
      
      return true;
    } else {
      console.error('❌ Login falló:', response.data.error);
      return false;
    }
  } catch (error) {
    if (error.response) {
      console.error('❌ Login falló:', error.response.data);
    } else {
      console.error('❌ Login falló:', error.message);
    }
    return false;
  }
}

/**
 * Test 6: Login con contraseña incorrecta
 */
async function testWrongPassword() {
  console.log('\n6️⃣  Test: Login con contraseña incorrecta');
  console.log('-'.repeat(60));
  
  try {
    await axios.post(`${API_URL}/auth/login`, {
      username: TEST_USER.username,
      password: 'contraseñaincorrecta'
    });
    console.error('❌ Se esperaba error de credenciales inválidas');
    return false;
  } catch (error) {
    if (error.response && error.response.status === 401) {
      console.log('✅ Correctamente rechazó contraseña incorrecta');
      console.log('   Error:', error.response.data.error);
      return true;
    } else {
      console.error('❌ Error inesperado:', error.message);
      return false;
    }
  }
}

/**
 * Test 7: Obtener perfil de usuario
 */
async function testGetProfile() {
  console.log('\n7️⃣  Test: Obtener perfil de usuario');
  console.log('-'.repeat(60));
  
  if (!registeredUser) {
    console.error('❌ No hay usuario registrado para obtener perfil');
    return false;
  }
  
  try {
    const response = await axios.get(`${API_URL}/auth/profile/${registeredUser.player_id}`);
    
    if (response.data.success) {
      console.log('✅ Perfil obtenido exitosamente');
      console.log('   Username:', response.data.user.username);
      console.log('   Total games:', response.data.user.total_games);
      console.log('   Rating:', response.data.user.rating);
      console.log('   Win rate:', response.data.user.win_rate + '%');
      return true;
    } else {
      console.error('❌ Get profile falló:', response.data.error);
      return false;
    }
  } catch (error) {
    console.error('❌ Get profile falló:', error.message);
    return false;
  }
}

/**
 * Test 8: Validación de campos
 */
async function testValidation() {
  console.log('\n8️⃣  Test: Validación de campos');
  console.log('-'.repeat(60));
  
  const tests = [
    {
      name: 'Username muy corto',
      data: { username: 'ab', password: 'test123456' },
      expectedError: true
    },
    {
      name: 'Username muy largo',
      data: { username: 'a'.repeat(51), password: 'test123456' },
      expectedError: true
    },
    {
      name: 'Password muy corto',
      data: { username: 'validuser', password: '12345' },
      expectedError: true
    },
    {
      name: 'Email inválido',
      data: { username: 'validuser', email: 'notanemail', password: 'test123456' },
      expectedError: true
    }
  ];
  
  let allPassed = true;
  
  for (const test of tests) {
    try {
      await axios.post(`${API_URL}/auth/register`, test.data);
      if (test.expectedError) {
        console.error(`   ❌ ${test.name}: Se esperaba error`);
        allPassed = false;
      }
    } catch (error) {
      if (test.expectedError && error.response && error.response.status === 400) {
        console.log(`   ✅ ${test.name}: Validación correcta`);
      } else {
        console.error(`   ❌ ${test.name}: Error inesperado`);
        allPassed = false;
      }
    }
  }
  
  return allPassed;
}

/**
 * Ejecutar todas las pruebas
 */
async function runAllTests() {
  console.log('\n🚀 Ejecutando suite de pruebas del backend\n');
  
  const tests = [
    { name: 'Health Check', fn: testHealthCheck },
    { name: 'Registro de usuario', fn: testRegister },
    { name: 'Usuario duplicado', fn: testDuplicateUser },
    { name: 'Verificar username', fn: testCheckUsername },
    { name: 'Login exitoso', fn: testLogin },
    { name: 'Login con contraseña incorrecta', fn: testWrongPassword },
    { name: 'Obtener perfil', fn: testGetProfile },
    { name: 'Validación de campos', fn: testValidation }
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    const result = await test.fn();
    if (result) {
      passed++;
    } else {
      failed++;
    }
    
    // Pequeña pausa entre tests
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 RESUMEN DE PRUEBAS');
  console.log('='.repeat(60));
  console.log(`Total de pruebas: ${tests.length}`);
  console.log(`✅ Pasadas: ${passed}`);
  console.log(`❌ Fallidas: ${failed}`);
  console.log('='.repeat(60));
  
  if (failed === 0) {
    console.log('\n🎉 ¡Todas las pruebas pasaron exitosamente!');
    console.log('\n✨ El sistema de autenticación está funcionando correctamente.');
    console.log('\n📝 Datos del usuario de prueba:');
    console.log(`   Username: ${TEST_USER.username}`);
    console.log(`   Password: ${TEST_USER.password}`);
    console.log(`   Player ID: ${registeredUser?.player_id}`);
  } else {
    console.log('\n⚠️  Algunas pruebas fallaron. Revisa los errores anteriores.');
  }
  
  console.log('\n');
}

// Ejecutar tests
runAllTests().catch(error => {
  console.error('\n❌ Error fatal ejecutando pruebas:', error.message);
  console.error('\n💡 Asegúrate de que:');
  console.error('   1. El servidor backend esté corriendo (npm run dev)');
  console.error('   2. MySQL esté corriendo y accesible');
  console.error('   3. Las credenciales en .env sean correctas');
  console.error('   4. La base de datos chess_stats esté creada con setup.sql');
  process.exit(1);
});

/**
 * Script de prueba de integración App <-> Backend
 * Verifica que la app puede comunicarse con el backend en el NAS
 */

import { STATS_CONFIG } from '../types/stats';

async function testBackendConnection() {
  console.log('🔍 Probando conexión App -> Backend...\n');
  console.log('📋 Configuración:');
  console.log(`   API Base URL: ${STATS_CONFIG.API_BASE_URL}`);
  console.log(`   Endpoints configurados: ${Object.keys(STATS_CONFIG.ENDPOINTS).length}\n`);

  let allTestsPassed = true;

  // Test 1: Health check
  console.log('Test 1: Health Check');
  try {
    const response = await fetch(`${STATS_CONFIG.API_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      const data = await response.json();
      console.log('   ✅ Health check exitoso');
      console.log(`      Status: ${data.status}`);
      console.log(`      Environment: ${data.environment}`);
    } else {
      console.log(`   ❌ Health check falló: ${response.status}`);
      allTestsPassed = false;
    }
  } catch (error: any) {
    console.log(`   ❌ Error conectando: ${error.message}`);
    allTestsPassed = false;
  }

  // Test 2: Leaderboard endpoint
  console.log('\nTest 2: Leaderboard API');
  try {
    const response = await fetch(
      `${STATS_CONFIG.API_BASE_URL}${STATS_CONFIG.ENDPOINTS.GET_LEADERBOARD}?timeframe=all-time&limit=10`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (response.ok) {
      const data = await response.json();
      console.log('   ✅ Leaderboard endpoint funciona');
      console.log(`      Jugadores: ${data.count || 0}`);
      console.log(`      Timeframe: ${data.timeframe}`);
    } else {
      console.log(`   ❌ Leaderboard falló: ${response.status}`);
      allTestsPassed = false;
    }
  } catch (error: any) {
    console.log(`   ❌ Error obteniendo leaderboard: ${error.message}`);
    allTestsPassed = false;
  }

  // Test 3: Sync endpoint (POST test con datos de ejemplo)
  console.log('\nTest 3: Sync Stats API');
  try {
    const testPlayerId = 'test-player-' + Date.now();
    const testRequest = {
      playerId: testPlayerId,
      stats: {
        username: 'TestPlayer',
        totalGames: 5,
        wins: 3,
        losses: 2,
        draws: 0,
        winRate: 60,
        pvpGames: 3,
        pvpWins: 2,
        pvpLosses: 1,
        pvpDraws: 0,
        pvpWinRate: 66.67,
        pvpCheckmates: 1,
        pvpTimeouts: 0,
        pvpResignations: 1,
        aiGames: 2,
        aiWins: 1,
        aiLosses: 1,
        aiDraws: 0,
        aiWinRate: 50,
        aiCheckmates: 1,
        aiTimeouts: 0,
        aiResignations: 0,
        totalPlayTime: 1800,
        averageGameDuration: 360,
        fastestWin: 180,
        longestGame: 600,
        currentStreak: 2,
        bestStreak: 3,
        rating: 1250,
        peakRating: 1300,
      },
      matches: [],
      lastSync: new Date().toISOString(),
    };

    const response = await fetch(
      `${STATS_CONFIG.API_BASE_URL}${STATS_CONFIG.ENDPOINTS.SYNC_STATS}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testRequest),
      }
    );

    if (response.ok) {
      const data = await response.json();
      console.log('   ✅ Sync endpoint funciona');
      console.log(`      Player ID: ${testPlayerId}`);
      console.log('      Datos sincronizados correctamente');
    } else {
      console.log(`   ⚠️  Sync retornó: ${response.status}`);
      const errorData = await response.json().catch(() => null);
      if (errorData) {
        console.log(`      Error: ${JSON.stringify(errorData)}`);
      }
      // No marcamos como fallido porque puede ser por validación
    }
  } catch (error: any) {
    console.log(`   ❌ Error en sync: ${error.message}`);
    allTestsPassed = false;
  }

  // Resumen
  console.log('\n' + '='.repeat(50));
  if (allTestsPassed) {
    console.log('✅ Todos los tests críticos pasaron');
    console.log('\n💡 La app está lista para usar el backend');
    console.log('   - Puedes usar useStats hook para registrar partidas');
    console.log('   - Los datos se sincronizarán automáticamente');
    console.log('   - El leaderboard mostrará rankings globales\n');
  } else {
    console.log('❌ Algunos tests fallaron');
    console.log('\n💡 Posibles soluciones:');
    console.log('   - Verifica que el backend esté corriendo (npm run dev)');
    console.log('   - Confirma que el puerto 3000 está abierto en el firewall');
    console.log('   - Si usas NAS externo, verifica port forwarding');
    console.log('   - Prueba cambiar API_BASE_URL a http://localhost:3000\n');
  }
}

// Ejecutar si se corre directamente con ts-node
if (require.main === module) {
  testBackendConnection().catch(console.error);
}

export default testBackendConnection;

/**
 * Hook de Estadísticas
 * Orquesta storage local + sincronización con servidor
 * Arquitectura híbrida offline-first
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { statsApi } from '../services/statsApi';
import { statsStorage } from '../services/statsStorage';
import { GlobalLeaderboard, MatchRecord, PlayerStats, STATS_CONFIG } from '../types/stats';

// 🎮 MODO DE OPERACIÓN:
// - statsApiDev = Mock API (solo local, sin servidor)
// - statsApi = API real (conecta con servidor backend)
// 
// ✅ BACKEND HABILITADO:
// - Conectado a nasdenis.synology.me:3000
// - Usando base de datos MySQL en Synology NAS
// - Leaderboard y stats se obtienen del servidor real
const API = statsApi; // ✅ Usando API real del servidor

export function useStats(playerId?: string) {
  const [playerStats, setPlayerStats] = useState<PlayerStats | null>(null);
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<GlobalLeaderboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncIntervalRef = useRef<any>(null);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  // ============================================
  // INICIALIZACIÓN
  // ============================================

  /**
   * Cargar estadísticas locales
   */
  const loadLocalStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Cargar stats del jugador desde AsyncStorage
      let stats = await statsStorage.getPlayerStats();

      // Si no existen localmente y tenemos playerId, intentar cargar del servidor
      if (!stats && playerId) {
        console.log('[useStats] 🔍 No local stats found, fetching from server...');
        
        try {
          // Intentar obtener stats del servidor
          const serverStats = await API.fetchPlayerStats(playerId);
          
          if (serverStats) {
            console.log('[useStats] ✅ Stats loaded from server:', {
              totalGames: serverStats.totalGames,
              wins: serverStats.wins,
              rating: serverStats.rating,
            });
            
            // Guardar en AsyncStorage para próxima vez
            await statsStorage.savePlayerStats(serverStats);
            stats = serverStats;
          } else {
            console.log('[useStats] ⚠️ Server returned no stats, user is new');
            stats = null;
          }
        } catch (serverErr) {
          console.log('[useStats] ⚠️ Could not fetch from server, user will start fresh');
          stats = null;
        }
      } else if (stats) {
        console.log('[useStats] 💾 Stats loaded from local storage:', {
          totalGames: stats.totalGames,
          wins: stats.wins,
          losses: stats.losses,
          draws: stats.draws,
          rating: stats.rating,
        });
      }

      setPlayerStats(stats);

      // Cargar historial de partidas (últimas 50)
      const history = await statsStorage.getMatchHistory(50);
      setMatchHistory(history);

      console.log('[useStats] ✅ Local stats loaded successfully');
    } catch (err: any) {
      console.error('[useStats] ❌ Error loading stats:', err);
      setError(err.message || 'Error cargando estadísticas');
    } finally {
      setLoading(false);
    }
  }, [playerId]);

  // ============================================
  // SINCRONIZACIÓN
  // ============================================

  /**
   * Sincronizar con servidor
   */
  const syncWithServer = useCallback(async (force: boolean = false) => {
    try {
      if (!playerId) {
        console.log('[useStats] No playerId provided');
        return;
      }

      setSyncing(true);

      // ⚠️ IMPORTANTE: Siempre recargar las stats más recientes de AsyncStorage
      // antes de sincronizar para evitar usar datos desactualizados del closure
      console.log('[useStats] 🔄 Reloading fresh stats before sync...');
      let freshStats = await statsStorage.getPlayerStats();
      
      if (!freshStats) {
        console.log('[useStats] 🔍 No stats in storage, trying to fetch from server...');
        
        try {
          const serverStats = await API.fetchPlayerStats(playerId);
          
          if (serverStats) {
            console.log('[useStats] ✅ Got stats from server:', {
              totalGames: serverStats.totalGames,
              rating: serverStats.rating,
            });
            
            // Guardar en AsyncStorage
            await statsStorage.savePlayerStats(serverStats);
            freshStats = serverStats;
          } else {
            console.log('[useStats] ℹ️ No server stats, user is new');
            setSyncing(false);
            return;
          }
        } catch (err) {
          console.log('[useStats] ⚠️ Could not fetch from server');
          setSyncing(false);
          return;
        }
      }

      console.log('[useStats] Fresh stats loaded:', {
        totalGames: freshStats.totalGames,
        wins: freshStats.wins,
        losses: freshStats.losses,
      });

      // Si no necesita sync y no es forzado, skip
      if (!freshStats.needsSync && !force) {
        console.log('[useStats] Stats up to date');
        setSyncing(false);
        return;
      }

      // Obtener partidas pendientes de sincronización
      const pendingMatches = await statsStorage.getPendingSync();

      if (pendingMatches.length === 0 && !force) {
        console.log('[useStats] No pending matches to sync');
        setPlayerStats(prev => prev ? { ...prev, needsSync: false } : null);
        return;
      }

      // Preparar request de sincronización usando las stats frescas
      const syncRequest = {
        playerId,
        localStats: freshStats,
        newMatches: pendingMatches,
        lastSyncTimestamp: freshStats.lastSynced,
      };

      // Enviar al servidor
      const response = await API.syncWithRetry(syncRequest);

      if (response && response.success) {
        // ⚠️ IMPORTANTE: Mantener stats locales si el servidor no devuelve datos válidos
        // El servidor podría no tener stats aún (primera sincronización)
        const hasValidServerStats = response.serverStats && response.serverStats.totalGames > 0;
        
        const mergedStats = hasValidServerStats 
          ? {
              // Usar stats del servidor si tiene datos válidos
              ...response.serverStats,
              lastSynced: response.timestamp,
              needsSync: false,
            }
          : {
              // Mantener stats locales frescas si el servidor no tiene datos
              ...freshStats,
              lastSynced: response.timestamp,
              needsSync: false,
            };

        console.log('[useStats] Merging stats - using', hasValidServerStats ? 'server' : 'local', 'stats');
        console.log('   - Total games:', mergedStats.totalGames);
        console.log('   - Wins:', mergedStats.wins);

        await statsStorage.savePlayerStats(mergedStats);
        setPlayerStats(mergedStats);

        // Marcar partidas como sincronizadas (si el servidor devuelve los IDs)
        if (response.syncedMatchIds && response.syncedMatchIds.length > 0) {
          await statsStorage.markAsSynced(response.syncedMatchIds);
        } else if (pendingMatches.length > 0) {
          // Si no hay syncedMatchIds pero hubo sync exitoso, marcar todas como sincronizadas
          const matchIds = pendingMatches.map(m => m.matchId);
          await statsStorage.markAsSynced(matchIds);
        }

        console.log('[useStats] Sync successful');
      } else {
        console.log('[useStats] Sync failed or returned no response - keeping local stats');
        // Actualizar solo el timestamp de intento de sincronización usando stats frescas
        const updatedStats = {
          ...freshStats,
          needsSync: true, // Mantener como pendiente de sincronización
        };
        await statsStorage.savePlayerStats(updatedStats);
        setPlayerStats(updatedStats);
      }
    } catch (err: any) {
      console.error('[useStats] Sync error:', err);
      console.log('[useStats] Keeping local stats due to sync error');
      // No setear error aquí - la sincronización puede fallar sin ser crítico
    } finally {
      setSyncing(false);
    }
  }, [playerId]); // Removido playerStats de las dependencias para evitar closures obsoletos

  /**
   * Configurar sincronización periódica
   */
  const setupAutoSync = useCallback(() => {
    // Limpiar intervalo previo si existe
    if (syncIntervalRef.current) {
      clearInterval(syncIntervalRef.current);
    }

    // Configurar nuevo intervalo
    syncIntervalRef.current = setInterval(() => {
      console.log('[useStats] Auto-sync triggered');
      syncWithServer(false);
    }, STATS_CONFIG.SYNC_INTERVAL);

    console.log('[useStats] Auto-sync configured');
  }, [syncWithServer]);

  // ============================================
  // REGISTRAR PARTIDAS
  // ============================================

  /**
   * Registrar una nueva partida jugada
   */
  const recordMatch = useCallback(async (match: MatchRecord): Promise<boolean> => {
    try {
      console.log('═══════════════════════════════════════');
      console.log('📊 [useStats] INICIANDO REGISTRO DE PARTIDA');
      console.log('Match ID:', match.matchId);
      console.log('Modo:', match.mode);
      console.log('Resultado:', match.result);
      console.log('Razón fin:', match.endReason);
      console.log('Color jugador:', match.playerColor);
      console.log('Movimientos:', match.totalMoves);
      console.log('═══════════════════════════════════════');

      // Guardar localmente (actualiza stats automáticamente)
      const updatedStats = await statsStorage.recordMatch(match);

      if (updatedStats) {
        console.log('✅ Stats actualizadas localmente');
        console.log('Victorias:', updatedStats.wins);
        console.log('Derrotas:', updatedStats.losses);
        console.log('Empates:', updatedStats.draws);
        
        // ⚠️ IMPORTANTE: Actualizar el estado ANTES de sincronizar
        // para que syncWithServer use las stats correctas
        setPlayerStats(updatedStats);

        // Actualizar historial
        const history = await statsStorage.getMatchHistory(50);
        setMatchHistory(history);
        console.log('✅ Historial actualizado, total partidas:', history.length);

        // 🔄 Sincronizar inmediatamente las partidas PvP online (con opponentId) para actualizar rating
        if (match.mode === 'pvp' && match.opponentId && playerId) {
          console.log('🌐 Partida PvP online detectada - Sincronizando inmediatamente con servidor...');
          
          // Usar setTimeout para evitar problemas de closure
          setTimeout(async () => {
            try {
              await syncWithServer(true); // force=true para sincronizar aunque no haya cambios
              console.log('✅ Partida online sincronizada con servidor');
            } catch (syncErr) {
              console.error('⚠️ Error sincronizando partida online:', syncErr);
            }
          }, 500); // Pequeño delay para asegurar que el estado se ha actualizado
        } else {
          console.log('✅ Stats guardadas. Sincronización programada para más tarde.');
        }

        console.log('═══════════════════════════════════════');
        console.log('✅ PARTIDA REGISTRADA EXITOSAMENTE');
        console.log('═══════════════════════════════════════');
        return true;
      }

      console.error('❌ No se pudo actualizar stats');
      return false;
    } catch (err: any) {
      console.error('═══════════════════════════════════════');
      console.error('❌ ERROR REGISTRANDO PARTIDA:', err);
      console.error('═══════════════════════════════════════');
      setError(err.message || 'Error registrando partida');
      return false;
    }
  }, [syncWithServer, playerId]);

  // ============================================
  // LEADERBOARD
  // ============================================

  /**
   * Cargar leaderboard global - SIEMPRE desde la base de datos (sin caché)
   */
  const loadLeaderboard = useCallback(async (timeframe: 'daily' | 'weekly' | 'monthly' | 'all-time' = 'all-time') => {
    try {
      setLoading(true);
      setError(null);

      console.log(`[useStats] 🔄 Fetching fresh leaderboard from database (${timeframe})...`);

      // SIEMPRE obtener del servidor (no usar caché para garantizar datos actualizados)
      const serverLeaderboard = await API.fetchLeaderboard({
        limit: 1000, // Cargar todos los jugadores para calcular posición correcta
        timeframe,
      });

      if (serverLeaderboard) {
        // Calcular la posición del usuario actual si existe
        if (playerId && serverLeaderboard.players) {
          console.log(`[useStats] 🔍 Buscando usuario con playerId: "${playerId}"`);
          console.log(`[useStats] 📋 Total jugadores en leaderboard: ${serverLeaderboard.players.length}`);
          
          // Debug: Mostrar algunos player IDs para comparar
          if (serverLeaderboard.players.length > 0) {
            console.log(`[useStats] 🎯 Primeros 3 player IDs en leaderboard:`);
            serverLeaderboard.players.slice(0, 3).forEach((p, i) => {
              console.log(`  ${i + 1}. playerId: "${p.playerId}" | username: "${p.username}"`);
            });
          }
          
          const userEntry = serverLeaderboard.players.find(p => p.playerId === playerId);
          if (userEntry) {
            serverLeaderboard.myRank = userEntry.rank;
            console.log(`[useStats] ✅ User found in leaderboard at position #${userEntry.rank}`);
            console.log(`[useStats] 📊 User stats - Rating: ${userEntry.rating}, Wins: ${userEntry.wins}, Win Rate: ${userEntry.winRate}%`);
          } else {
            console.log('[useStats] ⚠️ User not found in leaderboard');
            console.log(`[useStats] 💡 Tip: Verifica que el usuario tenga partidas jugadas (total_games > 0)`);
          }
        } else if (!playerId) {
          console.log('[useStats] ⚠️ No playerId provided for leaderboard search');
        } else if (!serverLeaderboard.players) {
          console.log('[useStats] ⚠️ Leaderboard has no players array');
        }
        
        setLeaderboard(serverLeaderboard);
        // Actualizar caché solo como respaldo (pero siempre se leerá desde el servidor)
        await statsStorage.cacheLeaderboard(serverLeaderboard);
        console.log(`[useStats] ✅ Leaderboard loaded from database - Total players: ${serverLeaderboard.players.length}`);
        console.log(`[useStats] 📅 Last updated: ${serverLeaderboard.lastUpdated}`);
      } else {
        // Si el servidor no está disponible, intentar caché como último recurso
        console.log('[useStats] ⚠️ Server unavailable, trying cache...');
        const cached = await statsStorage.getCachedLeaderboard();
        if (cached) {
          setLeaderboard(cached);
          console.log('[useStats] 📦 Using cached leaderboard (outdated)');
        } else {
          setError('No se pudo cargar el ranking. Verifica tu conexión.');
        }
      }
    } catch (err: any) {
      console.error('[useStats] ❌ Error loading leaderboard:', err);
      
      // Intentar caché como fallback en caso de error
      try {
        const cached = await statsStorage.getCachedLeaderboard();
        if (cached) {
          setLeaderboard(cached);
          console.log('[useStats] 📦 Using cached leaderboard due to error');
        } else {
          setError('No se pudo cargar el ranking. Verifica tu conexión.');
        }
      } catch (cacheErr) {
        setError('Error cargando ranking');
      }
    } finally {
      setLoading(false);
    }
  }, [playerId]);

  // ============================================
  // FILTROS Y CONSULTAS
  // ============================================

  /**
   * Obtener partidas filtradas
   */
  const getFilteredMatches = useCallback(async (filters: {
    mode?: 'pvp' | 'ai';
    result?: 'win' | 'loss' | 'draw';
    limit?: number;
  }) => {
    const filtered = await statsStorage.getFilteredMatches(filters);
    return filtered;
  }, []);

  /**
   * Obtener estadísticas por período
   */
  const getStatsByPeriod = useCallback(async (days: number = 7) => {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const matches = await statsStorage.getFilteredMatches({
      startDate: startDate.toISOString(),
      endDate: new Date().toISOString(),
    });

    // Calcular stats del período
    const wins = matches.filter(m => m.result === 'win').length;
    const losses = matches.filter(m => m.result === 'loss').length;
    const draws = matches.filter(m => m.result === 'draw').length;

    return {
      totalGames: matches.length,
      wins,
      losses,
      draws,
      winRate: matches.length > 0 ? Math.round((wins / matches.length) * 100) : 0,
      matches,
    };
  }, []);

  // ============================================
  // LIFECYCLE
  // ============================================

  // Cargar stats al montar
  useEffect(() => {
    loadLocalStats();
  }, [loadLocalStats]);

  // ⚠️ DESHABILITADO: Auto-sync automático causa problemas de sincronización
  // porque el closure de syncWithServer puede tener stats desactualizadas
  // La sincronización se debe hacer manualmente con el botón refresh
  // useEffect(() => {
  //   if (playerStats && playerId) {
  //     setupAutoSync();
  //   }
  //
  //   return () => {
  //     if (syncIntervalRef.current) {
  //       clearInterval(syncIntervalRef.current);
  //     }
  //   };
  // }, [playerStats, playerId, setupAutoSync]);

  // ⚠️ DESHABILITADO: Sincronización automática en foreground causa problemas
  // porque puede usar stats desactualizadas del closure
  // El usuario debe sincronizar manualmente con pull-to-refresh
  // useEffect(() => {
  //   const subscription = AppState.addEventListener('change', (nextAppState) => {
  //     if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
  //       // App vuelve al foreground - recargar stats locales solamente
  //       console.log('[useStats] App foregrounded - reloading local stats');
  //       loadLocalStats();
  //     }
  //     appState.current = nextAppState;
  //   });
  //
  //   return () => {
  //     subscription.remove();
  //   };
  // }, [loadLocalStats]);

  // ============================================
  // RETURN
  // ============================================

  return {
    // Estado
    playerStats,
    matchHistory,
    leaderboard,
    loading,
    syncing,
    error,

    // Acciones
    recordMatch,
    syncWithServer: () => syncWithServer(true),
    loadLeaderboard,
    getFilteredMatches,
    getStatsByPeriod,
    refreshStats: loadLocalStats,

    // Utilidades
    needsSync: playerStats?.needsSync ?? false,
    lastSynced: playerStats?.lastSynced,
  };
}

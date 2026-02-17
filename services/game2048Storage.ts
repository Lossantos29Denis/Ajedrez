/**
 * Servicio de almacenamiento local para estadísticas del 2048
 * Funciona como fallback si la API no está disponible
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GAME2048_CONFIG,
  Game2048Match,
  Game2048Stats,
  initGame2048Stats,
} from '../types/game2048Stats';
import { submitScore } from './leaderboard2048Api';

/**
 * Guarda estadísticas localmente
 */
export async function saveGame2048StatsLocal(stats: Game2048Stats): Promise<void> {
  try {
    await AsyncStorage.setItem(
      GAME2048_CONFIG.STORAGE_KEYS.STATS,
      JSON.stringify(stats)
    );
  } catch (error) {
    console.error('[Game2048Storage] Error saving stats:', error);
    throw error;
  }
}

/**
 * Carga estadísticas locales
 */
export async function loadGame2048StatsLocal(
  playerId: string,
  username: string
): Promise<Game2048Stats> {
  try {
    const data = await AsyncStorage.getItem(GAME2048_CONFIG.STORAGE_KEYS.STATS);
    
    if (data) {
      return JSON.parse(data);
    }
    
    // Si no hay datos, crear estadísticas iniciales
    const newStats = initGame2048Stats(playerId, username);
    await saveGame2048StatsLocal(newStats);
    return newStats;
  } catch (error) {
    console.error('[Game2048Storage] Error loading stats:', error);
    return initGame2048Stats(playerId, username);
  }
}

/**
 * Guarda un match localmente
 */
export async function saveGame2048MatchLocal(match: Game2048Match): Promise<void> {
  try {
    const data = await AsyncStorage.getItem(GAME2048_CONFIG.STORAGE_KEYS.MATCHES);
    const matches: Game2048Match[] = data ? JSON.parse(data) : [];
    
    matches.unshift(match); // Agregar al inicio
    
    // Mantener solo los últimos 100 matches
    if (matches.length > 100) {
      matches.length = 100;
    }
    
    await AsyncStorage.setItem(
      GAME2048_CONFIG.STORAGE_KEYS.MATCHES,
      JSON.stringify(matches)
    );
    // Si la partida no está sincronizada, agregar a la cola de pendientes
    try {
      if (!match.synced) {
        const pendingData = await AsyncStorage.getItem(GAME2048_CONFIG.STORAGE_KEYS.PENDING_SYNC);
        const pending: Game2048Match[] = pendingData ? JSON.parse(pendingData) : [];
        const exists = pending.some(m => m.matchId === match.matchId);
        if (!exists) {
          pending.push(match);
          await AsyncStorage.setItem(GAME2048_CONFIG.STORAGE_KEYS.PENDING_SYNC, JSON.stringify(pending));
        }
      }
    } catch (err) {
      console.error('[Game2048Storage] Error adding match to pending sync:', err);
    }
  } catch (error) {
    console.error('[Game2048Storage] Error saving match:', error);
    throw error;
  }
}

/**
 * Carga el historial de matches
 */
export async function loadGame2048MatchesLocal(): Promise<Game2048Match[]> {
  try {
    const data = await AsyncStorage.getItem(GAME2048_CONFIG.STORAGE_KEYS.MATCHES);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('[Game2048Storage] Error loading matches:', error);
    return [];
  }
}

/**
 * Limpia todos los datos del 2048
 */
export async function clearGame2048Data(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      GAME2048_CONFIG.STORAGE_KEYS.STATS,
      GAME2048_CONFIG.STORAGE_KEYS.MATCHES,
      GAME2048_CONFIG.STORAGE_KEYS.PENDING_SYNC,
    ]);
  } catch (error) {
    console.error('[Game2048Storage] Error clearing data:', error);
    throw error;
  }
}

/**
 * Obtener partidas pendientes de sincronización (2048)
 */
export async function getPendingGame2048Sync(): Promise<Game2048Match[]> {
  try {
    const data = await AsyncStorage.getItem(GAME2048_CONFIG.STORAGE_KEYS.PENDING_SYNC);
    return data ? JSON.parse(data) as Game2048Match[] : [];
  } catch (error) {
    console.error('[Game2048Storage] Error getting pending sync:', error);
    return [];
  }
}

/**
 * Marcar una partida 2048 como sincronizada localmente
 */
export async function markGame2048MatchAsSynced(matchId: string): Promise<boolean> {
  try {
    // Actualizar historial de matches
    const data = await AsyncStorage.getItem(GAME2048_CONFIG.STORAGE_KEYS.MATCHES);
    const matches: Game2048Match[] = data ? JSON.parse(data) : [];

    const updated = matches.map(m => m.matchId === matchId ? { ...m, synced: true, syncedAt: new Date().toISOString() } : m);

    await AsyncStorage.setItem(GAME2048_CONFIG.STORAGE_KEYS.MATCHES, JSON.stringify(updated));

    // Remover de pendientes si estaba allí
    const pendingData = await AsyncStorage.getItem(GAME2048_CONFIG.STORAGE_KEYS.PENDING_SYNC);
    const pending: Game2048Match[] = pendingData ? JSON.parse(pendingData) : [];
    const filtered = pending.filter(m => m.matchId !== matchId);
    await AsyncStorage.setItem(GAME2048_CONFIG.STORAGE_KEYS.PENDING_SYNC, JSON.stringify(filtered));

    console.log(`[Game2048Storage] Marked match ${matchId} as synced`);
    return true;
  } catch (error) {
    console.error('[Game2048Storage] Error marking match as synced:', error);
    return false;
  }
}

/**
 * Sincronizar partidas pendientes (2048) con el servidor
 */
export async function syncPendingGame2048Matches(playerId?: string): Promise<void> {
  try {
    if (!playerId) {
      console.log('[Game2048Storage] No playerId provided - skipping pending sync');
      return;
    }

    const pending = await getPendingGame2048Sync();
    if (!pending || pending.length === 0) {
      console.log('[Game2048Storage] No pending 2048 matches to sync');
      return;
    }

    console.log(`[Game2048Storage] Syncing ${pending.length} pending 2048 matches`);

    for (const m of pending) {
      try {
        await submitScore(playerId, m.score, m.highestTile, m.moves, m.won, m.duration);
        await markGame2048MatchAsSynced(m.matchId);
      } catch (err) {
        console.error('[Game2048Storage] Error syncing match', m.matchId, err);
        // No lanzar, continuar con el siguiente
      }
    }
    console.log('[Game2048Storage] Pending 2048 sync complete');
  } catch (error) {
    console.error('[Game2048Storage] Error syncing pending matches:', error);
  }
}

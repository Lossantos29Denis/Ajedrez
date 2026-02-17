/**
 * Local Storage Service para Estadísticas
 * Maneja persistencia local usando AsyncStorage
 * Funciona offline y sincroniza con servidor cuando hay conexión
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    MatchRecord,
    PlayerStats,
    STATS_CONFIG,
    getInitialPlayerStats,
    updateStatsWithMatch
} from '../types/stats';

class StatsStorageService {
  // ============================================
  // PLAYER STATS
  // ============================================
  
  /**
   * Obtener estadísticas del jugador local
   */
  async getPlayerStats(): Promise<PlayerStats | null> {
    try {
      const data = await AsyncStorage.getItem(STATS_CONFIG.STORAGE_KEYS.PLAYER_STATS);
      if (!data) return null;
      return JSON.parse(data) as PlayerStats;
    } catch (error) {
      console.error('[StatsStorage] Error getting player stats:', error);
      return null;
    }
  }
  
  /**
   * Guardar estadísticas del jugador
   */
  async savePlayerStats(stats: PlayerStats): Promise<boolean> {
    try {
      const jsonString = JSON.stringify(stats, null, 2);
      console.log('💾 [StatsStorage] Guardando stats en AsyncStorage:');
      console.log('   totalGames:', stats.totalGames);
      console.log('   wins:', stats.wins);
      console.log('   losses:', stats.losses);
      console.log('   draws:', stats.draws);
      console.log('   aiStats.gamesPlayed:', stats.aiStats.gamesPlayed);
      console.log('   aiStats.wins:', stats.aiStats.wins);
      
      await AsyncStorage.setItem(
        STATS_CONFIG.STORAGE_KEYS.PLAYER_STATS,
        jsonString
      );
      console.log('✅ [StatsStorage] Player stats saved successfully');
      return true;
    } catch (error) {
      console.error('❌ [StatsStorage] Error saving player stats:', error);
      return false;
    }
  }
  
  /**
   * Inicializar estadísticas de un nuevo jugador
   */
  async initializePlayerStats(playerId: string, username: string): Promise<PlayerStats> {
    const initialStats = getInitialPlayerStats(playerId, username);
    await this.savePlayerStats(initialStats);
    return initialStats;
  }
  
  /**
   * Actualizar estadísticas con una nueva partida
   */
  async recordMatch(match: MatchRecord): Promise<PlayerStats | null> {
    try {
      console.log('💾 [StatsStorage] Iniciando guardado local...');
      let stats = await this.getPlayerStats();
      
      if (!stats) {
        console.log('💾 [StatsStorage] No hay stats previas, inicializando...');
        // Si no hay stats, inicializar (usar playerId de la partida)
        stats = await this.initializePlayerStats(match.playerId, 'Player');
      }
      
      console.log('💾 [StatsStorage] Stats previas encontradas');
      console.log('   - Partidas antes:', stats.totalGames);
      console.log('   - Victorias antes:', stats.wins);
      console.log('   - Derrotas antes:', stats.losses);
      console.log('   - Empates antes:', stats.draws);
      
      // Actualizar stats con la nueva partida
      const updatedStats = updateStatsWithMatch(stats, match);
      
      console.log('💾 [StatsStorage] Stats calculadas');
      console.log('   - Partidas después:', updatedStats.totalGames);
      console.log('   - Victorias después:', updatedStats.wins);
      console.log('   - Derrotas después:', updatedStats.losses);
      console.log('   - Empates después:', updatedStats.draws);
      
      // Guardar stats actualizadas
      await this.savePlayerStats(updatedStats);
      console.log('✅ [StatsStorage] Stats guardadas en AsyncStorage');
      
      // Guardar la partida en el historial
      await this.saveMatch(match);
      console.log('✅ [StatsStorage] Partida guardada en historial');
      
      // Marcar como pendiente de sincronización si no está sincronizada
      if (!match.synced) {
        await this.addPendingSync(match);
        console.log('✅ [StatsStorage] Marcada como pendiente de sincronización');
      }
      
      console.log('✅ [StatsStorage] Match recorded successfully');
      return updatedStats;
    } catch (error) {
      console.error('❌ [StatsStorage] Error recording match:', error);
      return null;
    }
  }
  
  // ============================================
  // MATCH HISTORY
  // ============================================
  
  /**
   * Obtener historial completo de partidas
   */
  async getMatchHistory(limit?: number): Promise<MatchRecord[]> {
    try {
      const data = await AsyncStorage.getItem(STATS_CONFIG.STORAGE_KEYS.MATCH_HISTORY);
      if (!data) return [];
      
      let matches = JSON.parse(data) as MatchRecord[];
      
      // Ordenar por fecha (más reciente primero)
      matches.sort((a, b) => new Date(b.endTime).getTime() - new Date(a.endTime).getTime());
      
      // Limitar si se especifica
      if (limit && limit > 0) {
        matches = matches.slice(0, limit);
      }
      
      return matches;
    } catch (error) {
      console.error('[StatsStorage] Error getting match history:', error);
      return [];
    }
  }
  
  /**
   * Guardar una partida en el historial
   */
  async saveMatch(match: MatchRecord): Promise<boolean> {
    try {
      const history = await this.getMatchHistory();
      
      // Verificar si la partida ya existe (evitar duplicados)
      const existingIndex = history.findIndex(m => m.matchId === match.matchId);
      
      if (existingIndex >= 0) {
        // Actualizar partida existente
        history[existingIndex] = match;
      } else {
        // Agregar nueva partida
        history.push(match);
      }
      
      // Guardar historial actualizado
      await AsyncStorage.setItem(
        STATS_CONFIG.STORAGE_KEYS.MATCH_HISTORY,
        JSON.stringify(history)
      );
      
      console.log('[StatsStorage] Match saved to history');
      return true;
    } catch (error) {
      console.error('[StatsStorage] Error saving match:', error);
      return false;
    }
  }
  
  /**
   * Obtener partidas por filtros
   */
  async getFilteredMatches(filters: {
    mode?: 'pvp' | 'ai';
    result?: 'win' | 'loss' | 'draw';
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<MatchRecord[]> {
    try {
      let matches = await this.getMatchHistory();
      
      // Aplicar filtros
      if (filters.mode) {
        matches = matches.filter(m => m.mode === filters.mode);
      }
      
      if (filters.result) {
        matches = matches.filter(m => m.result === filters.result);
      }
      
      if (filters.startDate) {
        matches = matches.filter(m => m.endTime >= filters.startDate!);
      }
      
      if (filters.endDate) {
        matches = matches.filter(m => m.endTime <= filters.endDate!);
      }
      
      // Limitar resultados
      if (filters.limit && filters.limit > 0) {
        matches = matches.slice(0, filters.limit);
      }
      
      return matches;
    } catch (error) {
      console.error('[StatsStorage] Error filtering matches:', error);
      return [];
    }
  }
  
  /**
   * Limpiar historial de partidas
   */
  async clearMatchHistory(): Promise<boolean> {
    try {
      await AsyncStorage.removeItem(STATS_CONFIG.STORAGE_KEYS.MATCH_HISTORY);
      console.log('[StatsStorage] Match history cleared');
      return true;
    } catch (error) {
      console.error('[StatsStorage] Error clearing match history:', error);
      return false;
    }
  }
  
  // ============================================
  // SYNC MANAGEMENT
  // ============================================
  
  /**
   * Obtener partidas pendientes de sincronización
   */
  async getPendingSync(): Promise<MatchRecord[]> {
    try {
      const data = await AsyncStorage.getItem(STATS_CONFIG.STORAGE_KEYS.PENDING_SYNC);
      if (!data) return [];
      return JSON.parse(data) as MatchRecord[];
    } catch (error) {
      console.error('[StatsStorage] Error getting pending sync:', error);
      return [];
    }
  }
  
  /**
   * Agregar partida a la cola de sincronización
   */
  async addPendingSync(match: MatchRecord): Promise<boolean> {
    try {
      const pending = await this.getPendingSync();
      
      // Verificar si ya está en la cola
      const exists = pending.some(m => m.matchId === match.matchId);
      if (!exists) {
        pending.push(match);
        await AsyncStorage.setItem(
          STATS_CONFIG.STORAGE_KEYS.PENDING_SYNC,
          JSON.stringify(pending)
        );
      }
      
      return true;
    } catch (error) {
      console.error('[StatsStorage] Error adding to pending sync:', error);
      return false;
    }
  }
  
  /**
   * Marcar partidas como sincronizadas
   */
  async markAsSynced(matchIds: string[]): Promise<boolean> {
    try {
      // Actualizar partidas en el historial
      const history = await this.getMatchHistory();
      const updatedHistory = history.map(match => {
        if (matchIds.includes(match.matchId)) {
          return { ...match, synced: true, syncedAt: new Date().toISOString() };
        }
        return match;
      });
      
      await AsyncStorage.setItem(
        STATS_CONFIG.STORAGE_KEYS.MATCH_HISTORY,
        JSON.stringify(updatedHistory)
      );
      
      // Remover de pendientes
      const pending = await this.getPendingSync();
      const updatedPending = pending.filter(m => !matchIds.includes(m.matchId));
      
      await AsyncStorage.setItem(
        STATS_CONFIG.STORAGE_KEYS.PENDING_SYNC,
        JSON.stringify(updatedPending)
      );
      
      console.log(`[StatsStorage] Marked ${matchIds.length} matches as synced`);
      return true;
    } catch (error) {
      console.error('[StatsStorage] Error marking as synced:', error);
      return false;
    }
  }
  
  /**
   * Actualizar timestamp de última sincronización en stats
   */
  async updateSyncTimestamp(): Promise<boolean> {
    try {
      const stats = await this.getPlayerStats();
      if (stats) {
        stats.lastSynced = new Date().toISOString();
        stats.needsSync = false;
        await this.savePlayerStats(stats);
      }
      return true;
    } catch (error) {
      console.error('[StatsStorage] Error updating sync timestamp:', error);
      return false;
    }
  }
  
  // ============================================
  // CACHE MANAGEMENT
  // ============================================
  
  /**
   * Guardar leaderboard en caché
   */
  async cacheLeaderboard(leaderboard: any): Promise<boolean> {
    try {
      const cacheData = {
        data: leaderboard,
        timestamp: new Date().toISOString(),
      };
      
      await AsyncStorage.setItem(
        STATS_CONFIG.STORAGE_KEYS.LEADERBOARD_CACHE,
        JSON.stringify(cacheData)
      );
      
      return true;
    } catch (error) {
      console.error('[StatsStorage] Error caching leaderboard:', error);
      return false;
    }
  }
  
  /**
   * Obtener leaderboard del caché si es válido
   */
  async getCachedLeaderboard(): Promise<any | null> {
    try {
      const data = await AsyncStorage.getItem(STATS_CONFIG.STORAGE_KEYS.LEADERBOARD_CACHE);
      if (!data) return null;
      
      const cacheData = JSON.parse(data);
      const cacheAge = Date.now() - new Date(cacheData.timestamp).getTime();
      
      // Verificar si el caché es válido
      if (cacheAge < STATS_CONFIG.LEADERBOARD_CACHE_TTL) {
        return cacheData.data;
      }
      
      return null;
    } catch (error) {
      console.error('[StatsStorage] Error getting cached leaderboard:', error);
      return null;
    }
  }
  
  // ============================================
  // UTILITY METHODS
  // ============================================
  
  /**
   * Resetear todas las estadísticas (para testing o reset de usuario)
   */
  async resetAllStats(): Promise<boolean> {
    try {
      await AsyncStorage.multiRemove([
        STATS_CONFIG.STORAGE_KEYS.PLAYER_STATS,
        STATS_CONFIG.STORAGE_KEYS.MATCH_HISTORY,
        STATS_CONFIG.STORAGE_KEYS.PENDING_SYNC,
        STATS_CONFIG.STORAGE_KEYS.LEADERBOARD_CACHE,
      ]);
      
      console.log('[StatsStorage] All stats reset');
      return true;
    } catch (error) {
      console.error('[StatsStorage] Error resetting stats:', error);
      return false;
    }
  }
  
  /**
   * Obtener tamaño aproximado del storage usado
   */
  async getStorageSize(): Promise<{ stats: number; matches: number; total: number }> {
    try {
      const statsData = await AsyncStorage.getItem(STATS_CONFIG.STORAGE_KEYS.PLAYER_STATS);
      const matchesData = await AsyncStorage.getItem(STATS_CONFIG.STORAGE_KEYS.MATCH_HISTORY);
      
      const statsSize = statsData ? new Blob([statsData]).size : 0;
      const matchesSize = matchesData ? new Blob([matchesData]).size : 0;
      
      return {
        stats: statsSize,
        matches: matchesSize,
        total: statsSize + matchesSize,
      };
    } catch (error) {
      console.error('[StatsStorage] Error getting storage size:', error);
      return { stats: 0, matches: 0, total: 0 };
    }
  }
}

// Exportar instancia singleton
export const statsStorage = new StatsStorageService();

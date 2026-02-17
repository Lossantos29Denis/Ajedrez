/**
 * API Service para Estadísticas
 * Maneja comunicación con servidor MySQL
 * Endpoints REST para sincronización, leaderboard, etc.
 */

import {
  FetchLeaderboardRequest,
  GlobalLeaderboard,
  MatchRecord,
  PlayerStats,
  STATS_CONFIG,
  SyncStatsRequest,
  SyncStatsResponse
} from '../types/stats';

// Export API_BASE_URL for other services
export const API_BASE_URL = STATS_CONFIG.API_BASE_URL;

class StatsApiService {
  private baseUrl: string;
  private requestTimeout: number = 10000; // 10 segundos

  constructor() {
    this.baseUrl = STATS_CONFIG.API_BASE_URL;
  }

  // ============================================
  // NETWORK UTILITIES
  // ============================================

  /**
   * Verificar conectividad a internet
   */
  async isOnline(): Promise<boolean> {
    try {
      // Simple check: intentar hacer una request HEAD a un endpoint confiable
      // o usar una variable de estado que se actualice con listeners
      // Por ahora, usamos un approach simple
      return true; // TODO: Implementar verificación real o usar expo-network cuando esté disponible
    } catch (error) {
      console.error('[StatsAPI] Error checking network:', error);
      return false;
    }
  }

  /**
   * Wrapper para fetch con timeout y manejo de errores
   */
  private async fetchWithTimeout(
    url: string,
    options: RequestInit = {},
    timeout: number = this.requestTimeout
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);
      return response;
    } catch (error: any) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('Request timeout');
      }
      
      throw error;
    }
  }

  // ============================================
  // SYNC ENDPOINTS
  // ============================================

  /**
   * Sincronizar estadísticas del jugador con el servidor
   */
  async syncPlayerStats(request: SyncStatsRequest): Promise<SyncStatsResponse | null> {
    try {
      const online = await this.isOnline();
      if (!online) {
        console.log('[StatsAPI] Offline - skipping sync');
        return null;
      }

      const url = `${this.baseUrl}${STATS_CONFIG.ENDPOINTS.SYNC_STATS}`;
      
      // Backend espera: { playerId, stats, matches, lastSync }
      // Frontend envía: { playerId, localStats, newMatches, lastSyncTimestamp }
      // Necesitamos aplanar la estructura de PlayerStats (pvpStats.gamesPlayed → pvpGames)
      const stats = request.localStats;
      const backendRequest = {
        playerId: request.playerId,
        stats: {
          username: stats.username,
          totalGames: stats.totalGames,
          wins: stats.wins,
          losses: stats.losses,
          draws: stats.draws,
          winRate: stats.winRate,
          
          // PvP Stats (aplanar)
          pvpGames: stats.pvpStats.gamesPlayed,
          pvpWins: stats.pvpStats.wins,
          pvpLosses: stats.pvpStats.losses,
          pvpDraws: stats.pvpStats.draws,
          pvpWinRate: stats.pvpStats.winRate,
          pvpCheckmates: stats.pvpStats.checkmates,
          pvpTimeouts: stats.pvpStats.timeouts,
          pvpResignations: stats.pvpStats.resignations,
          
          // AI Stats (aplanar)
          aiGames: stats.aiStats.gamesPlayed,
          aiWins: stats.aiStats.wins,
          aiLosses: stats.aiStats.losses,
          aiDraws: stats.aiStats.draws,
          aiWinRate: stats.aiStats.winRate,
          aiCheckmates: stats.aiStats.checkmates,
          aiTimeouts: stats.aiStats.timeouts,
          aiResignations: stats.aiStats.resignations,
          
          // Tiempo
          totalPlayTime: stats.totalPlayTime,
          averageGameDuration: stats.averageGameDuration,
          fastestWin: stats.fastestWin,
          longestGame: stats.longestGame,
          
          // Rachas
          currentStreak: stats.currentStreak,
          bestStreak: stats.bestStreak,
          
          // Rating
          rating: stats.rating,
          peakRating: stats.peakRating,
        },
        // Limpiar matches: remover campos que el backend rechaza
        matches: request.newMatches.map(match => {
          // Validar que opponentId sea GUID válido o null
          const isValidGuid = (id?: string) => {
            if (!id) return false;
            const guidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            return guidRegex.test(id);
          };

          return {
            matchId: match.matchId,
            mode: match.mode,
            result: match.result,
            endReason: match.endReason,
            playerColor: match.playerColor,
            opponentName: match.opponentName,
            opponentId: isValidGuid(match.opponentId) ? match.opponentId : null,
            aiDifficulty: match.aiDifficulty,
            duration: match.duration,
            startTime: match.startTime,
            endTime: match.endTime,
            totalMoves: match.totalMoves,
            openingName: match.openingName,
            finalFen: match.finalFen,
            pgn: match.pgn,
            ratingBefore: match.ratingBefore,
            ratingAfter: match.ratingAfter,
            ratingChange: match.ratingChange,
            // NO enviar: playerId, synced, createdAt (campos locales)
          };
        }),
        lastSync: request.lastSyncTimestamp,
      };
      
      const response = await this.fetchWithTimeout(url, {
        method: 'POST',
        body: JSON.stringify(backendRequest),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[StatsAPI] Sync failed:', response.status, errorText);
        throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
      }

      const data: SyncStatsResponse = await response.json();
      console.log('[StatsAPI] Stats synced successfully');
      
      return data;
    } catch (error) {
      console.error('[StatsAPI] Error syncing stats:', error);
      return null;
    }
  }

  /**
   * Enviar partida individual al servidor
   */
  async submitMatch(match: MatchRecord): Promise<boolean> {
    try {
      const online = await this.isOnline();
      if (!online) {
        console.log('[StatsAPI] Offline - match will be synced later');
        return false;
      }

      const url = `${this.baseUrl}${STATS_CONFIG.ENDPOINTS.SUBMIT_MATCH}`;
      
      const response = await this.fetchWithTimeout(url, {
        method: 'POST',
        body: JSON.stringify(match),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      console.log('[StatsAPI] Match submitted successfully');
      return true;
    } catch (error) {
      console.error('[StatsAPI] Error submitting match:', error);
      return false;
    }
  }

  // ============================================
  // LEADERBOARD ENDPOINTS
  // ============================================

  /**
   * Obtener leaderboard global
   */
  async fetchLeaderboard(
    request: FetchLeaderboardRequest = {}
  ): Promise<GlobalLeaderboard | null> {
    try {
      const online = await this.isOnline();
      if (!online) {
        console.log('[StatsAPI] Offline - cannot fetch leaderboard');
        return null;
      }

      // Construir query params
      const params = new URLSearchParams();
      if (request.limit) params.append('limit', request.limit.toString());
      if (request.offset) params.append('offset', request.offset.toString());
      if (request.timeframe) params.append('timeframe', request.timeframe);
      if (request.region) params.append('region', request.region);

      const url = `${this.baseUrl}${STATS_CONFIG.ENDPOINTS.GET_LEADERBOARD}?${params}`;
      
      const response = await this.fetchWithTimeout(url, {
        method: 'GET',
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('[StatsAPI] Leaderboard fetched successfully');
      
      // Mapear campos del backend (snake_case) al frontend (camelCase)
      if (data.success && data.leaderboard) {
        const mappedLeaderboard: GlobalLeaderboard = {
          players: data.leaderboard.map((player: any) => ({
            rank: player.rank_position,
            playerId: player.player_id,
            username: player.username,
            avatar: player.avatar_url,
            rating: player.rating,
            wins: player.wins,
            totalGames: player.total_games,
            winRate: player.win_rate,
            country: player.country,
          })),
          lastUpdated: data.updatedAt || new Date().toISOString(),
          myRank: undefined, // Se calculará en el componente si es necesario
        };
        return mappedLeaderboard;
      }
      
      return null;
    } catch (error) {
      console.error('[StatsAPI] Error fetching leaderboard:', error);
      return null;
    }
  }

  /**
   * Obtener estadísticas de un jugador específico del servidor
   */
  async fetchPlayerStats(playerId: string): Promise<PlayerStats | null> {
    try {
      const online = await this.isOnline();
      if (!online) {
        console.log('[StatsAPI] Offline - cannot fetch player stats');
        return null;
      }

      const url = `${this.baseUrl}${STATS_CONFIG.ENDPOINTS.GET_PLAYER_STATS.replace(':playerId', playerId)}`;
      
      const response = await this.fetchWithTimeout(url, {
        method: 'GET',
      });

      if (!response.ok) {
        if (response.status === 404) {
          console.log('[StatsAPI] Player not found on server (new player)');
          return null;
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Backend devuelve: { success: true, stats: {...} }
      // Necesitamos transformar de snake_case (DB) a camelCase (app)
      if (!data.success || !data.stats) {
        console.log('[StatsAPI] Invalid response format');
        return null;
      }

      const dbStats = data.stats;
      
      // Transformar de snake_case a camelCase
      const playerStats: PlayerStats = {
        playerId: dbStats.player_id,
        username: dbStats.username || 'Player',
        avatar: undefined,
        
        // Estadísticas generales
        totalGames: dbStats.total_games || 0,
        wins: dbStats.wins || 0,
        losses: dbStats.losses || 0,
        draws: dbStats.draws || 0,
        winRate: dbStats.win_rate || 0,
        
        // PvP Stats
        pvpStats: {
          gamesPlayed: dbStats.pvp_games || 0,
          wins: dbStats.pvp_wins || 0,
          losses: dbStats.pvp_losses || 0,
          draws: dbStats.pvp_draws || 0,
          winRate: dbStats.pvp_win_rate || 0,
          checkmates: dbStats.pvp_checkmates || 0,
          timeouts: dbStats.pvp_timeouts || 0,
          resignations: dbStats.pvp_resignations || 0,
        },
        
        // AI Stats
        aiStats: {
          gamesPlayed: dbStats.ai_games || 0,
          wins: dbStats.ai_wins || 0,
          losses: dbStats.ai_losses || 0,
          draws: dbStats.ai_draws || 0,
          winRate: dbStats.ai_win_rate || 0,
          checkmates: dbStats.ai_checkmates || 0,
          timeouts: dbStats.ai_timeouts || 0,
          resignations: dbStats.ai_resignations || 0,
        },
        
        // Tiempo
        totalPlayTime: dbStats.total_play_time || 0,
        averageGameDuration: dbStats.average_game_duration || 0,
        fastestWin: dbStats.fastest_win || null,
        longestGame: dbStats.longest_game || null,
        
        // Rachas
        currentStreak: dbStats.current_streak || 0,
        bestStreak: dbStats.best_streak || 0,
        
        // Rating
        rating: dbStats.rating || 1200,
        peakRating: dbStats.peak_rating || 1200,
        
        // Metadatos
        createdAt: dbStats.created_at,
        lastPlayed: dbStats.last_played,
        lastSynced: dbStats.last_synced,
        
        // Control
        needsSync: false, // Acabamos de sincronizar
      };
      
      console.log('[StatsAPI] ✅ Player stats fetched and transformed:', {
        totalGames: playerStats.totalGames,
        wins: playerStats.wins,
        rating: playerStats.rating,
      });
      
      return playerStats;
    } catch (error) {
      console.error('[StatsAPI] Error fetching player stats:', error);
      return null;
    }
  }

  // ============================================
  // RETRY LOGIC
  // ============================================

  /**
   * Reintentar una operación con backoff exponencial
   */
  async retryOperation<T>(
    operation: () => Promise<T>,
    maxRetries: number = STATS_CONFIG.MAX_RETRY_ATTEMPTS,
    baseDelay: number = STATS_CONFIG.RETRY_DELAY
  ): Promise<T | null> {
    let lastError: any;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        console.log(`[StatsAPI] Retry attempt ${attempt + 1}/${maxRetries}`);
        
        if (attempt < maxRetries - 1) {
          // Backoff exponencial: baseDelay * 2^attempt
          const delay = baseDelay * Math.pow(2, attempt);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    console.error('[StatsAPI] All retry attempts failed:', lastError);
    return null;
  }

  /**
   * Sincronizar con reintentos automáticos
   */
  async syncWithRetry(request: SyncStatsRequest): Promise<SyncStatsResponse | null> {
    return this.retryOperation(() => this.syncPlayerStats(request));
  }
}

// Exportar instancia singleton
export const statsApi = new StatsApiService();

// ============================================
// MOCK API (para desarrollo sin backend)
// ============================================

/**
 * Mock API Service para testing sin servidor real
 * Eliminar o comentar cuando tengas backend real
 */
export class MockStatsApiService extends StatsApiService {
  async isOnline(): Promise<boolean> {
    // Simular que siempre hay conexión para testing
    return true;
  }

  async syncPlayerStats(request: SyncStatsRequest): Promise<SyncStatsResponse> {
    // Simular delay de red
    await new Promise(resolve => setTimeout(resolve, 500));

    console.log('[MockAPI] Simulating sync...');
    
    // Retornar respuesta mock
    return {
      success: true,
      serverStats: request.localStats,
      syncedMatchIds: request.newMatches.map(m => m.matchId),
      timestamp: new Date().toISOString(),
    };
  }

  async submitMatch(match: MatchRecord): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, 300));
    console.log('[MockAPI] Match submitted (mock)');
    return true;
  }

  async fetchLeaderboard(request: FetchLeaderboardRequest = {}): Promise<GlobalLeaderboard> {
    await new Promise(resolve => setTimeout(resolve, 700));
    
    // Generar leaderboard mock
    const mockPlayers = Array.from({ length: request.limit || 100 }, (_, i) => ({
      rank: i + 1,
      playerId: `player-${i + 1}`,
      username: `Player ${i + 1}`,
      rating: 2000 - (i * 10),
      wins: Math.floor(Math.random() * 100) + 50,
      totalGames: Math.floor(Math.random() * 200) + 100,
      winRate: Math.floor(Math.random() * 30) + 50,
    }));

    return {
      players: mockPlayers,
      lastUpdated: new Date().toISOString(),
      myRank: Math.floor(Math.random() * 100) + 1,
    };
  }

  async fetchPlayerStats(playerId: string): Promise<PlayerStats | null> {
    await new Promise(resolve => setTimeout(resolve, 400));
    console.log('[MockAPI] Fetching player stats (mock)');
    return null; // Retornar null para usar stats locales
  }
}

// Para desarrollo: usar MockStatsApiService
// Para producción: usar statsApi
export const statsApiDev = new MockStatsApiService();

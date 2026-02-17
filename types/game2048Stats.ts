/**
 * Tipos para estadísticas del juego 2048
 */

export interface Game2048Stats {
  playerId: string;
  username: string;
  highScore: number;
  totalGames: number;
  totalMoves: number;
  wins: number; // Alcanzó 2048
  bestTile: number; // Mayor ficha alcanzada
  averageScore: number;
  averageMoves: number;
  fastestWin: number | null; // Menor número de movimientos para ganar
  createdAt: string;
  lastPlayed: string;
  lastSynced?: string;
  needsSync: boolean;
}

export interface Game2048Match {
  matchId: string;
  playerId: string;
  score: number;
  moves: number;
  highestTile: number;
  won: boolean; // Alcanzó 2048
  duration: number; // En segundos
  startTime: string;
  endTime: string;
  synced: boolean;
  createdAt: string;
}

export interface Game2048Leaderboard {
  rank: number;
  playerId: string;
  username: string;
  highScore: number;
  totalGames: number;
  wins: number;
  bestTile: number;
}

export interface SyncGame2048Request {
  playerId: string;
  stats: Game2048Stats;
  newMatches: Game2048Match[];
  lastSyncTimestamp?: string;
}

export interface SyncGame2048Response {
  success: boolean;
  serverStats: Game2048Stats;
  syncedMatchIds: string[];
  timestamp: string;
}

// Configuración para 2048
export const GAME2048_CONFIG = {
  STORAGE_KEYS: {
    STATS: '@game2048_stats',
    MATCHES: '@game2048_matches',
    PENDING_SYNC: '@game2048_pending_sync',
  },
  
  // Endpoints (añadir al backend existente)
  ENDPOINTS: {
    SYNC_STATS: '/api/game2048/sync',
    GET_STATS: '/api/game2048/stats/:playerId',
    GET_LEADERBOARD: '/api/game2048/leaderboard',
    SUBMIT_MATCH: '/api/game2048/matches',
  },
};

/**
 * Actualiza las estadísticas con el resultado de una partida
 */
export function updateGame2048Stats(
  stats: Game2048Stats,
  match: Game2048Match
): Game2048Stats {
  const newStats = { ...stats };
  
  newStats.totalGames += 1;
  newStats.totalMoves += match.moves;
  
  // Actualizar high score
  if (match.score > newStats.highScore) {
    newStats.highScore = match.score;
  }
  
  // Actualizar mejor ficha
  if (match.highestTile > newStats.bestTile) {
    newStats.bestTile = match.highestTile;
  }
  
  // Contar victorias (alcanzó 2048)
  if (match.won) {
    newStats.wins += 1;
    
    // Actualizar victoria más rápida
    if (newStats.fastestWin === null || match.moves < newStats.fastestWin) {
      newStats.fastestWin = match.moves;
    }
  }
  
  // Calcular promedios
  newStats.averageScore = Math.round(
    (newStats.averageScore * (newStats.totalGames - 1) + match.score) / newStats.totalGames
  );
  
  newStats.averageMoves = Math.round(
    newStats.totalMoves / newStats.totalGames
  );
  
  newStats.lastPlayed = match.endTime;
  newStats.needsSync = true;
  
  return newStats;
}

/**
 * Inicializa estadísticas vacías para un nuevo jugador
 */
export function initGame2048Stats(playerId: string, username: string): Game2048Stats {
  return {
    playerId,
    username,
    highScore: 0,
    totalGames: 0,
    totalMoves: 0,
    wins: 0,
    bestTile: 0,
    averageScore: 0,
    averageMoves: 0,
    fastestWin: null,
    createdAt: new Date().toISOString(),
    lastPlayed: new Date().toISOString(),
    needsSync: false,
  };
}

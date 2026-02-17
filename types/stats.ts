/**
 * Sistema de Estadísticas - Tipos y Modelos
 * Arquitectura híbrida: Local (AsyncStorage/SQLite) + Servidor MySQL
 */

// ============================================
// MODELOS DE DATOS
// ============================================

export interface PlayerStats {
  playerId: string; // UUID o ID del usuario
  username: string;
  avatar?: string;
  
  // Estadísticas generales
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number; // Calculado: wins / totalGames
  
  // Por modo de juego
  pvpStats: GameModeStats;
  aiStats: GameModeStats;
  
  // Estadísticas de tiempo
  totalPlayTime: number; // En segundos
  averageGameDuration: number; // En segundos
  fastestWin: number | null; // En segundos
  longestGame: number | null; // En segundos
  
  // Rachas
  currentStreak: number; // Victorias consecutivas actuales
  bestStreak: number; // Mejor racha histórica
  
  // Rating/ELO (opcional)
  rating?: number;
  peakRating?: number;
  
  // Metadatos
  createdAt: string; // ISO date
  lastPlayed: string; // ISO date
  lastSynced?: string; // ISO date - última sincronización con servidor
  
  // Control de sincronización
  needsSync: boolean; // true si hay cambios locales no sincronizados
}

export interface GameModeStats {
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  
  // Estadísticas específicas por modo
  checkmates: number;
  timeouts: number;
  resignations: number;
}

export interface MatchRecord {
  matchId: string; // UUID
  playerId: string;
  
  // Información del juego
  mode: 'pvp' | 'ai';
  result: 'win' | 'loss' | 'draw';
  endReason: 'checkmate' | 'timeout' | 'resignation' | 'stalemate' | 'draw-agreement' | 'insufficient-material';
  
  // Modo de juego
  isLocalPvp?: boolean; // true = PvP local (mismo dispositivo), false/undefined = Online PvP o AI
  
  // Detalles de la partida
  playerColor: 'white' | 'black';
  opponentName?: string; // Nombre del oponente (si es PvP) o "AI - Medium"
  opponentId?: string; // ID del oponente (si es online)
  opponentRating?: number; // 📊 Rating del oponente para cálculo ELO
  aiDifficulty?: number; // 1-5 si es vs AI
  
  // Tiempo
  duration: number; // Duración en segundos
  startTime: string; // ISO date
  endTime: string; // ISO date
  
  // Movimientos
  totalMoves: number;
  openingName?: string; // Ej: "Apertura Española", "Defensa Siciliana"
  
  // PGN y FEN
  finalFen?: string;
  pgn?: string; // Notación de la partida completa
  
  // Rating cambios (si aplica)
  ratingBefore?: number;
  ratingAfter?: number;
  ratingChange?: number;
  
  // Control de sincronización
  synced: boolean;
  createdAt: string;
  syncedAt?: string;
}

export interface GlobalLeaderboard {
  players: LeaderboardEntry[];
  lastUpdated: string;
  myRank?: number; // Posición del jugador actual
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  username: string;
  avatar?: string;
  rating: number;
  wins: number;
  totalGames: number;
  winRate: number;
  country?: string;
}

export interface DailyChallenge {
  challengeId: string;
  date: string;
  fen: string; // Posición inicial
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  solution?: string; // Secuencia de movimientos
  completed: boolean;
  attempts: number;
}

// ============================================
// API REQUEST/RESPONSE TYPES
// ============================================

export interface SyncStatsRequest {
  playerId: string;
  localStats: PlayerStats;
  newMatches: MatchRecord[]; // Partidas no sincronizadas
  lastSyncTimestamp?: string;
}

export interface SyncStatsResponse {
  success: boolean;
  serverStats: PlayerStats; // Stats actualizadas del servidor
  conflicts?: StatsConflict[]; // Si hay conflictos de sincronización
  syncedMatchIds: string[]; // IDs de partidas que se sincronizaron
  timestamp: string;
}

export interface StatsConflict {
  field: string;
  localValue: any;
  serverValue: any;
  resolution: 'keep-local' | 'keep-server' | 'merge';
}

export interface FetchLeaderboardRequest {
  limit?: number;
  offset?: number;
  timeframe?: 'daily' | 'weekly' | 'monthly' | 'all-time';
  region?: string;
}

export interface FetchLeaderboardResponse {
  leaderboard: GlobalLeaderboard;
  timestamp: string;
}

// ============================================
// CONFIGURACIÓN Y CONSTANTES
// ============================================

export const STATS_CONFIG = {
  // API endpoints - Synology NAS
  // Para pruebas locales: usa tu IP local
  // Para producción: cambiar a 'http://nasdenis.synology.me:3000'
  API_BASE_URL: 'http://nasdenis.synology.me:3000', // Backend local en tu PC
  
  ENDPOINTS: {
    SYNC_STATS: '/api/stats/sync',
    GET_LEADERBOARD: '/api/leaderboard',
    GET_PLAYER_STATS: '/api/stats/:playerId',
    SUBMIT_MATCH: '/api/matches',
    GET_DAILY_CHALLENGE: '/api/challenges/daily',
  },
  
  // Storage keys
  STORAGE_KEYS: {
    PLAYER_STATS: '@chess_player_stats',
    MATCH_HISTORY: '@chess_match_history',
    PENDING_SYNC: '@chess_pending_sync',
    LEADERBOARD_CACHE: '@chess_leaderboard_cache',
  },
  
  // Sincronización
  SYNC_INTERVAL: 5 * 60 * 1000, // 5 minutos
  MAX_RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 2000, // 2 segundos
  
  // Cache
  LEADERBOARD_CACHE_TTL: 10 * 60 * 1000, // 10 minutos
};

// ============================================
// HELPERS Y UTILIDADES
// ============================================

export const calculateWinRate = (wins: number, totalGames: number): number => {
  if (totalGames === 0) return 0;
  return Math.round((wins / totalGames) * 100);
};

export const getInitialPlayerStats = (playerId: string, username: string): PlayerStats => ({
  playerId,
  username,
  totalGames: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  winRate: 0,
  pvpStats: {
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    winRate: 0,
    checkmates: 0,
    timeouts: 0,
    resignations: 0,
  },
  aiStats: {
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    winRate: 0,
    checkmates: 0,
    timeouts: 0,
    resignations: 0,
  },
  totalPlayTime: 0,
  averageGameDuration: 0,
  fastestWin: null,
  longestGame: null,
  currentStreak: 0,
  bestStreak: 0,
  createdAt: new Date().toISOString(),
  lastPlayed: new Date().toISOString(),
  needsSync: false,
});

export const updateStatsWithMatch = (stats: PlayerStats, match: MatchRecord): PlayerStats => {
  const modeStats = match.mode === 'pvp' ? stats.pvpStats : stats.aiStats;
  
  // 🎮 Determinar si esta partida afecta el rating
  // Solo afectan: AI y PvP Online (no PvP Local)
  const affectsRating = match.mode === 'ai' || (match.mode === 'pvp' && !match.isLocalPvp);
  
  // Actualizar totales generales
  const totalGames = stats.totalGames + 1;
  let wins = stats.wins;
  let losses = stats.losses;
  let draws = stats.draws;
  
  // Actualizar por modo
  let modeWins = modeStats.wins;
  let modeLosses = modeStats.losses;
  let modeDraws = modeStats.draws;
  
  // Actualizar racha
  let currentStreak = stats.currentStreak;
  let bestStreak = stats.bestStreak;
  let fastestWin = stats.fastestWin;
  
  if (match.result === 'win') {
    wins++;
    modeWins++;
    currentStreak++;
    if (currentStreak > bestStreak) {
      bestStreak = currentStreak;
    }
    
    // Actualizar victoria más rápida
    if (!fastestWin || match.duration < fastestWin) {
      fastestWin = match.duration;
    }
  } else if (match.result === 'loss') {
    losses++;
    modeLosses++;
    currentStreak = 0;
  } else {
    draws++;
    modeDraws++;
    currentStreak = 0;
  }
  
  // Actualizar juego más largo
  let longestGame = stats.longestGame;
  if (!longestGame || match.duration > longestGame) {
    longestGame = match.duration;
  }
  
  // Actualizar contadores específicos
  let checkmates = modeStats.checkmates;
  let timeouts = modeStats.timeouts;
  let resignations = modeStats.resignations;
  
  if (match.endReason === 'checkmate') {
    checkmates++;
  } else if (match.endReason === 'timeout') {
    timeouts++;
  } else if (match.endReason === 'resignation') {
    resignations++;
  }
  
  // Recalcular promedios
  const totalPlayTime = stats.totalPlayTime + match.duration;
  const averageGameDuration = Math.round(totalPlayTime / totalGames);
  
  const updatedModeStats: GameModeStats = {
    ...modeStats,
    gamesPlayed: modeStats.gamesPlayed + 1,
    wins: modeWins,
    losses: modeLosses,
    draws: modeDraws,
    winRate: calculateWinRate(modeWins, modeStats.gamesPlayed + 1),
    checkmates,
    timeouts,
    resignations,
  };
  
  // 🎯 Calcular nuevo rating solo si la partida afecta el rating
  let newRating = stats.rating || 1200;
  let newPeakRating = stats.peakRating || 1200;
  
  if (affectsRating && match.ratingChange) {
    // Si el match ya tiene ratingChange calculado, usarlo
    newRating = (stats.rating || 1200) + match.ratingChange;
  } else if (affectsRating) {
    // Sistema ELO mejorado que considera rating del oponente
    const currentRating = stats.rating || 1200;
    
    // Factor K dinámico: más alto para jugadores nuevos, más bajo para veteranos
    let K = 32;
    if (totalGames < 10) {
      K = 40; // Jugadores nuevos: cambios más rápidos
    } else if (totalGames < 30) {
      K = 32; // Jugadores intermedios
    } else {
      K = 24; // Jugadores experimentados: cambios más graduales
    }
    
    // Para IA: usar rating estimado basado en dificultad
    // Para PvP sin opponentRating: usar rating promedio
    const opponentRating = match.opponentRating || 
      (match.mode === 'ai' && match.aiDifficulty ? (800 + (match.aiDifficulty * 200)) : 1200);
    
    // Calcular probabilidad esperada de victoria (fórmula ELO)
    const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - currentRating) / 400));
    
    // Resultado real: 1 = victoria, 0.5 = empate, 0 = derrota
    let actualScore = 0.5; // empate por defecto
    if (match.result === 'win') {
      actualScore = 1;
    } else if (match.result === 'loss') {
      actualScore = 0;
    }
    
    // Calcular cambio de rating: K * (resultado real - resultado esperado)
    const ratingChange = Math.round(K * (actualScore - expectedScore));
    newRating = currentRating + ratingChange;
    
    console.log('[Stats] 📊 Rating calculation:', {
      currentRating,
      opponentRating,
      expectedScore: expectedScore.toFixed(3),
      actualScore,
      K,
      ratingChange,
      newRating
    });
  }
  
  // Asegurar que el rating no baje de 800 (piso mínimo)
  newRating = Math.max(800, newRating);
  
  // Actualizar peak rating si es necesario
  if (newRating > newPeakRating) {
    newPeakRating = newRating;
  }
  
  return {
    ...stats,
    totalGames,
    wins,
    losses,
    draws,
    winRate: calculateWinRate(wins, totalGames),
    totalPlayTime,
    averageGameDuration,
    fastestWin,
    longestGame,
    currentStreak,
    bestStreak,
    rating: newRating,
    peakRating: newPeakRating,
    lastPlayed: match.endTime,
    needsSync: true,
    [match.mode === 'pvp' ? 'pvpStats' : 'aiStats']: updatedModeStats,
  };
};

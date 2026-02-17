/**
 * Hook para gestionar estadísticas del 2048
 */

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
    loadGame2048MatchesLocal,
    loadGame2048StatsLocal,
    saveGame2048MatchLocal,
    saveGame2048StatsLocal,
} from '../services/game2048Storage';
import {
    Game2048Match,
    Game2048Stats,
    initGame2048Stats,
    updateGame2048Stats,
} from '../types/game2048Stats';

export function useGame2048Stats() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Game2048Stats | null>(null);
  const [matches, setMatches] = useState<Game2048Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cargar estadísticas al montar
  useEffect(() => {
    loadStats();
  }, [user]);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const playerId = user?.player_id || 'local-player';
      const username = user?.username || 'Jugador';

      const [loadedStats, loadedMatches] = await Promise.all([
        loadGame2048StatsLocal(playerId, username),
        loadGame2048MatchesLocal(),
      ]);

      setStats(loadedStats);
      setMatches(loadedMatches);
    } catch (err) {
      console.error('[useGame2048Stats] Error loading stats:', err);
      setError('Error al cargar estadísticas');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Registra una partida terminada
   */
  const recordMatch = useCallback(
    async (match: Game2048Match) => {
      try {
        if (!stats) return;

        // Actualizar estadísticas
        const updatedStats = updateGame2048Stats(stats, match);
        
        // Guardar localmente
        await Promise.all([
          saveGame2048StatsLocal(updatedStats),
          saveGame2048MatchLocal(match),
        ]);

        // Actualizar estado
        setStats(updatedStats);
        setMatches((prev) => [match, ...prev]);

        console.log('[useGame2048Stats] Match recorded:', {
          score: match.score,
          moves: match.moves,
          won: match.won,
        });
      } catch (err) {
        console.error('[useGame2048Stats] Error recording match:', err);
        setError('Error al guardar la partida');
      }
    },
    [stats]
  );

  /**
   * Reinicia todas las estadísticas
   */
  const resetStats = useCallback(async () => {
    try {
      const playerId = user?.player_id || 'local-player';
      const username = user?.username || 'Jugador';
      
      const newStats = initGame2048Stats(playerId, username);
      await saveGame2048StatsLocal(newStats);
      
      setStats(newStats);
      setMatches([]);
    } catch (err) {
      console.error('[useGame2048Stats] Error resetting stats:', err);
      setError('Error al reiniciar estadísticas');
    }
  }, [user]);

  return {
    stats,
    matches,
    loading,
    error,
    recordMatch,
    resetStats,
    refreshStats: loadStats,
  };
}

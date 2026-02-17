/**
 * Controlador del leaderboard
 */

const { getPool } = require('../config/database');

/**
 * Obtener tabla de clasificación
 */
exports.getLeaderboard = async (req, res) => {
  const pool = getPool();

  try {
    const { timeframe = 'all-time', limit = 100 } = req.query;

    // Validar timeframe
    const validTimeframes = ['daily', 'weekly', 'monthly', 'all-time'];
    if (!validTimeframes.includes(timeframe)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid timeframe',
        validTimeframes
      });
    }

    // Intentar obtener desde cache
    const [cachedData] = await pool.query(
      `SELECT 
        lc.rank_position,
        lc.rating,
        lc.wins,
        lc.total_games,
        lc.win_rate,
        lc.last_updated,
        p.player_id,
        p.username,
        p.avatar_url,
        p.country,
        p.current_streak,
        p.best_streak
      FROM leaderboard_cache lc
      JOIN players p ON lc.player_id = p.player_id
      WHERE lc.timeframe = ?
      ORDER BY lc.rank_position ASC
      LIMIT ?`,
      [timeframe, parseInt(limit)]
    );

    // Si el cache está vacío o desactualizado (más de 5 minutos), construir desde players
    if (cachedData.length === 0 || 
        (new Date() - new Date(cachedData[0].last_updated)) > 5 * 60 * 1000) {
      
      console.log(`🔄 Building leaderboard directly from players table for ${timeframe}...`);
      
      // Calcular fecha de corte según timeframe
      let cutoffDate = new Date();
      switch (timeframe) {
        case 'daily':
          cutoffDate.setDate(cutoffDate.getDate() - 1);
          break;
        case 'weekly':
          cutoffDate.setDate(cutoffDate.getDate() - 7);
          break;
        case 'monthly':
          cutoffDate.setMonth(cutoffDate.getMonth() - 1);
          break;
        case 'all-time':
        default:
          cutoffDate.setFullYear(cutoffDate.getFullYear() - 10); // Últimos 10 años
          break;
      }

      // Obtener jugadores activos ordenados por rating
      const [freshData] = await pool.query(
        `SELECT 
          @rank := @rank + 1 AS rank_position,
          p.player_id,
          p.username,
          p.avatar_url,
          p.country,
          p.rating,
          p.wins,
          p.total_games,
          p.win_rate,
          p.current_streak,
          p.best_streak,
          NOW() AS last_updated
        FROM players p
        CROSS JOIN (SELECT @rank := 0) r
        WHERE p.total_games > 0 
          AND p.last_played >= ?
        ORDER BY p.rating DESC, p.wins DESC, p.total_games DESC
        LIMIT ?`,
        [cutoffDate, parseInt(limit)]
      );

      console.log(`✅ Leaderboard built - ${freshData.length} players`);
      return res.json({
        success: true,
        leaderboard: freshData,
        timeframe,
        count: freshData.length,
        cached: false,
        updatedAt: new Date().toISOString()
      });
    }

    console.log(`✅ Leaderboard from cache - ${cachedData.length} players (last updated: ${cachedData[0]?.last_updated})`);
    res.json({
      success: true,
      leaderboard: cachedData,
      timeframe,
      count: cachedData.length,
      cached: true,
      updatedAt: cachedData[0]?.last_updated || new Date().toISOString()
    });

  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leaderboard',
      message: error.message
    });
  }
};

/**
 * Reconstruir cache del leaderboard (admin only)
 */
exports.rebuildLeaderboard = async (req, res) => {
  const pool = getPool();

  try {
    const { timeframe = 'all-time' } = req.body;

    const validTimeframes = ['daily', 'weekly', 'monthly', 'all-time'];
    if (!validTimeframes.includes(timeframe)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid timeframe',
        validTimeframes
      });
    }

    console.log(`Rebuilding leaderboard for ${timeframe}...`);
    await pool.query('CALL sp_rebuild_leaderboard(?)', [timeframe]);

    res.json({
      success: true,
      message: `Leaderboard rebuilt for ${timeframe}`,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error rebuilding leaderboard:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to rebuild leaderboard',
      message: error.message
    });
  }
};

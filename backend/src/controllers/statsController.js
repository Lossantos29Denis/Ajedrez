/**
 * Controlador de estadísticas
 */

const { getPool } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

/**
 * Sincronizar estadísticas del jugador
 */
exports.syncPlayerStats = async (req, res) => {
  const pool = getPool();
  let connection;

  try {
    const { playerId, stats, matches, lastSync } = req.body;

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // 1. Crear o actualizar jugador
    const [existingPlayer] = await connection.query(
      'SELECT player_id, last_synced FROM players WHERE player_id = ?',
      [playerId]
    );

    if (existingPlayer.length === 0) {
      // Crear nuevo jugador
      await connection.query(
        `INSERT INTO players (
          player_id, username, total_games, wins, losses, draws, win_rate,
          pvp_games, pvp_wins, pvp_losses, pvp_draws, pvp_win_rate,
          pvp_checkmates, pvp_timeouts, pvp_resignations,
          ai_games, ai_wins, ai_losses, ai_draws, ai_win_rate,
          ai_checkmates, ai_timeouts, ai_resignations,
          total_play_time, average_game_duration, fastest_win, longest_game,
          current_streak, best_streak, rating, peak_rating
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          playerId,
          stats.username || `Player_${playerId.slice(0, 8)}`,
          stats.totalGames || 0,
          stats.wins || 0,
          stats.losses || 0,
          stats.draws || 0,
          stats.winRate || 0,
          stats.pvpGames || 0,
          stats.pvpWins || 0,
          stats.pvpLosses || 0,
          stats.pvpDraws || 0,
          stats.pvpWinRate || 0,
          stats.pvpCheckmates || 0,
          stats.pvpTimeouts || 0,
          stats.pvpResignations || 0,
          stats.aiGames || 0,
          stats.aiWins || 0,
          stats.aiLosses || 0,
          stats.aiDraws || 0,
          stats.aiWinRate || 0,
          stats.aiCheckmates || 0,
          stats.aiTimeouts || 0,
          stats.aiResignations || 0,
          stats.totalPlayTime || 0,
          stats.averageGameDuration || 0,
          stats.fastestWin || null,
          stats.longestGame || null,
          stats.currentStreak || 0,
          stats.bestStreak || 0,
          stats.rating || 1200,
          stats.peakRating || 1200
        ]
      );
    } else {
      // Actualizar jugador existente (usar los datos más recientes)
      await connection.query(
        `UPDATE players SET
          total_games = ?, wins = ?, losses = ?, draws = ?, win_rate = ?,
          pvp_games = ?, pvp_wins = ?, pvp_losses = ?, pvp_draws = ?, pvp_win_rate = ?,
          pvp_checkmates = ?, pvp_timeouts = ?, pvp_resignations = ?,
          ai_games = ?, ai_wins = ?, ai_losses = ?, ai_draws = ?, ai_win_rate = ?,
          ai_checkmates = ?, ai_timeouts = ?, ai_resignations = ?,
          total_play_time = ?, average_game_duration = ?, fastest_win = ?, longest_game = ?,
          current_streak = ?, best_streak = ?, rating = ?, peak_rating = ?,
          last_synced = NOW()
        WHERE player_id = ?`,
        [
          stats.totalGames || 0,
          stats.wins || 0,
          stats.losses || 0,
          stats.draws || 0,
          stats.winRate || 0,
          stats.pvpGames || 0,
          stats.pvpWins || 0,
          stats.pvpLosses || 0,
          stats.pvpDraws || 0,
          stats.pvpWinRate || 0,
          stats.pvpCheckmates || 0,
          stats.pvpTimeouts || 0,
          stats.pvpResignations || 0,
          stats.aiGames || 0,
          stats.aiWins || 0,
          stats.aiLosses || 0,
          stats.aiDraws || 0,
          stats.aiWinRate || 0,
          stats.aiCheckmates || 0,
          stats.aiTimeouts || 0,
          stats.aiResignations || 0,
          stats.totalPlayTime || 0,
          stats.averageGameDuration || 0,
          stats.fastestWin || null,
          stats.longestGame || null,
          stats.currentStreak || 0,
          stats.bestStreak || 0,
          stats.rating || 1200,
          stats.peakRating || 1200,
          playerId
        ]
      );
    }

    // 2. Sincronizar partidas nuevas
    let syncedMatches = 0;
    let conflicts = 0;

    if (matches && matches.length > 0) {
      for (const match of matches) {
        // Verificar si la partida ya existe
        const [existing] = await connection.query(
          'SELECT match_id FROM matches WHERE match_id = ?',
          [match.matchId]
        );

        if (existing.length === 0) {
          // Insertar nueva partida
          await connection.query(
            `INSERT INTO matches (
              match_id, player_id, mode, result, end_reason, player_color,
              opponent_name, opponent_id, ai_difficulty, duration,
              start_time, end_time, total_moves, opening_name,
              final_fen, pgn, rating_before, rating_after, rating_change
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              match.matchId,
              playerId,
              match.mode,
              match.result,
              match.endReason,
              match.playerColor,
              match.opponentName || null,
              match.opponentId || null,
              match.aiDifficulty || null,
              match.duration,
              new Date(match.startTime),
              new Date(match.endTime),
              match.totalMoves,
              match.openingName || null,
              match.finalFEN || null,
              match.pgn || null,
              match.ratingBefore || null,
              match.ratingAfter || null,
              match.ratingChange || null
            ]
          );
          syncedMatches++;
        } else {
          conflicts++;
        }
      }
    }

    // 3. Registrar log de sincronización
    await connection.query(
      `INSERT INTO sync_log (player_id, sync_type, matches_synced, conflicts_resolved, sync_status)
       VALUES (?, ?, ?, ?, ?)`,
      [playerId, 'full', syncedMatches, conflicts, 'success']
    );

    await connection.commit();

    // 4. El leaderboard se reconstruirá automáticamente cuando se consulte
    // (ver leaderboardController - ahora usa query directa sin stored procedure)
    console.log('✅ Stats synced - leaderboard will update on next request');

    // 5. Obtener datos actualizados del servidor
    const [serverStats] = await connection.query(
      'SELECT * FROM players WHERE player_id = ?',
      [playerId]
    );

    const [serverMatches] = await connection.query(
      'SELECT * FROM matches WHERE player_id = ? ORDER BY end_time DESC LIMIT 100',
      [playerId]
    );

    res.json({
      success: true,
      syncedMatches,
      conflicts,
      serverStats: serverStats[0] || null,
      serverMatches: serverMatches || [],
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Error syncing stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to sync stats',
      message: error.message
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

/**
 * Registrar nueva partida
 */
exports.submitMatch = async (req, res) => {
  const pool = getPool();
  let connection;

  try {
    const match = req.body;
    const playerId = match.playerId;

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Verificar que el jugador existe
    const [player] = await connection.query(
      'SELECT player_id FROM players WHERE player_id = ?',
      [playerId]
    );

    if (player.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Player not found'
      });
    }

    // Insertar partida
    const matchId = match.matchId || uuidv4();
    await connection.query(
      `INSERT INTO matches (
        match_id, player_id, mode, result, end_reason, player_color,
        opponent_name, opponent_id, ai_difficulty, duration,
        start_time, end_time, total_moves, opening_name,
        final_fen, pgn, rating_before, rating_after, rating_change
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        matchId,
        playerId,
        match.mode,
        match.result,
        match.endReason,
        match.playerColor,
        match.opponentName || null,
        match.opponentId || null,
        match.aiDifficulty || null,
        match.duration,
        new Date(match.startTime),
        new Date(match.endTime),
        match.totalMoves,
        match.openingName || null,
        match.finalFEN || null,
        match.pgn || null,
        match.ratingBefore || null,
        match.ratingAfter || null,
        match.ratingChange || null
      ]
    );

    // Actualizar estadísticas usando stored procedure
    await connection.query(
      'CALL sp_update_player_stats(?, ?, ?, ?, ?)',
      [playerId, match.mode, match.result, match.duration, match.endReason]
    );

    await connection.commit();

    // Reconstruir el leaderboard para reflejar los cambios inmediatamente
    console.log('🔄 Rebuilding leaderboard after match submission...');
    try {
      await connection.query('CALL sp_rebuild_leaderboard(?)', ['all-time']);
      console.log('✅ Leaderboard rebuilt successfully');
    } catch (leaderboardError) {
      console.error('⚠️ Error rebuilding leaderboard:', leaderboardError.message);
      // No fallar el registro de partida si el leaderboard falla
    }

    res.json({
      success: true,
      matchId,
      message: 'Match recorded successfully'
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Error submitting match:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit match',
      message: error.message
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

/**
 * Obtener estadísticas de un jugador
 */
exports.getPlayerStats = async (req, res) => {
  const pool = getPool();

  try {
    const { playerId } = req.params;

    const [stats] = await pool.query(
      'SELECT * FROM players WHERE player_id = ?',
      [playerId]
    );

    if (stats.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Player not found'
      });
    }

    res.json({
      success: true,
      stats: stats[0]
    });

  } catch (error) {
    console.error('Error fetching player stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch stats',
      message: error.message
    });
  }
};

/**
 * Obtener historial de partidas
 */
exports.getMatchHistory = async (req, res) => {
  const pool = getPool();

  try {
    const { playerId } = req.params;
    const { limit = 100, offset = 0, mode } = req.query;

    let query = 'SELECT * FROM matches WHERE player_id = ?';
    const params = [playerId];

    if (mode) {
      query += ' AND mode = ?';
      params.push(mode);
    }

    query += ' ORDER BY end_time DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [matches] = await pool.query(query, params);

    res.json({
      success: true,
      matches,
      count: matches.length
    });

  } catch (error) {
    console.error('Error fetching match history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch match history',
      message: error.message
    });
  }
};

/**
 * Eliminar todos los datos de un jugador (GDPR)
 */
exports.deletePlayerData = async (req, res) => {
  const pool = getPool();
  let connection;

  try {
    const { playerId } = req.params;

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Eliminar jugador (CASCADE eliminará matches, leaderboard_cache, sync_log)
    const [result] = await connection.query(
      'DELETE FROM players WHERE player_id = ?',
      [playerId]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        error: 'Player not found'
      });
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Player data deleted successfully'
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Error deleting player data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete player data',
      message: error.message
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

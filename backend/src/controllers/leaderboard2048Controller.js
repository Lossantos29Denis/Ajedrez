/**
 * Controlador de leaderboard para 2048
 */

const db = require('../config/database');

/**
 * Obtener el leaderboard global (top jugadores por puntuación total)
 */
exports.getGlobalLeaderboard = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    const query = `
      SELECT 
        p.player_id as id,
        p.username,
        COALESCE(SUM(s.score), 0) as total_score,
        COALESCE(MAX(s.score), 0) as best_score,
        COALESCE(MAX(s.highest_tile), 0) as highest_tile,
        COUNT(s.id) as games_played,
        COALESCE(SUM(CASE WHEN s.won = 1 THEN 1 ELSE 0 END), 0) as games_won
      FROM players p
      LEFT JOIN game2048_scores s ON p.player_id = s.player_id
      GROUP BY p.player_id, p.username
      HAVING total_score > 0
      ORDER BY total_score DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const rows = await db.query(query);

    // Obtener el total de jugadores
    const countResult = await db.query(`
      SELECT COUNT(DISTINCT player_id) as total
      FROM game2048_scores
    `);

    const total = (countResult && countResult[0]) ? countResult[0].total : 0;

    res.json({
      success: true,
      data: {
        leaderboard: rows || [],
        total: total,
        limit,
        offset
      }
    });
  } catch (error) {
    console.error('Error obteniendo leaderboard global:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener el leaderboard global'
    });
  }
};

/**
 * Obtener las mejores puntuaciones individuales
 */
exports.getBestScores = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const query = `
      SELECT 
        s.id,
        s.score,
        s.highest_tile,
        s.moves_count,
        s.won,
        s.created_at,
        p.username
      FROM game2048_scores s
      INNER JOIN players p ON s.player_id = p.player_id
      ORDER BY s.score DESC, s.highest_tile DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const rows = await db.query(query);

    res.json({
      success: true,
      data: {
        scores: rows,
        limit,
        offset
      }
    });
  } catch (error) {
    console.error('Error obteniendo mejores puntuaciones:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener las mejores puntuaciones'
    });
  }
};

/**
 * Registrar una nueva puntuación
 */
exports.submitScore = async (req, res) => {
  try {
    const { playerId, score, highestTile, movesCount, won, duration } = req.body;

    // Validación
    if (!playerId || score === undefined) {
      return res.status(400).json({
        success: false,
        error: 'playerId y score son requeridos'
      });
    }

    // Verificar que el playerId exista en la tabla players
    try {
      const playerRows = await db.query(`SELECT player_id FROM players WHERE player_id = ?`, [playerId]);
      if (!playerRows || playerRows.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'playerId no encontrado en la base de datos'
        });
      }
    } catch (err) {
      console.error('Error comprobando playerId en DB:', err);
      return res.status(500).json({ success: false, error: 'Error comprobando playerId' });
    }

    const query = `
      INSERT INTO game2048_scores 
      (player_id, score, highest_tile, moves_count, won, duration, created_at)
      VALUES (?, ?, ?, ?, ?, ?, NOW())
    `;

    const result = await db.query(query, [
      playerId,
      score,
      highestTile || 0,
      movesCount || 0,
      won ? 1 : 0,
      duration || 0
    ]);

    res.json({
      success: true,
      data: {
        id: result.insertId,
        message: 'Puntuación registrada correctamente'
      }
    });
  } catch (error) {
    console.error('Error registrando puntuación:', error);
    res.status(500).json({
      success: false,
      error: 'Error al registrar la puntuación'
    });
  }
};

/**
 * Obtener estadísticas de un usuario específico
 */
exports.getUserStats = async (req, res) => {
  try {
    const { userId } = req.params;

    // Estadísticas generales
    const stats = await db.query(`
      SELECT 
        COUNT(*) as games_played,
        COALESCE(SUM(score), 0) as total_score,
        COALESCE(MAX(score), 0) as best_score,
        COALESCE(AVG(score), 0) as average_score,
        COALESCE(MAX(highest_tile), 0) as highest_tile,
        COALESCE(SUM(CASE WHEN won = 1 THEN 1 ELSE 0 END), 0) as games_won,
        COALESCE(SUM(moves_count), 0) as total_moves,
        COALESCE(AVG(duration), 0) as average_duration
      FROM game2048_scores
      WHERE player_id = ?
    `, [userId]);

    // Ranking del usuario
    const ranking = await db.query(`
      SELECT COUNT(*) + 1 as rank
      FROM (
        SELECT player_id, SUM(score) as total_score
        FROM game2048_scores
        GROUP BY player_id
        HAVING total_score > (
          SELECT SUM(score)
          FROM game2048_scores
          WHERE player_id = ?
        )
      ) as rankings
    `, [userId]);

    // Últimas 10 partidas
    const recentGames = await db.query(`
      SELECT 
        id,
        score,
        highest_tile,
        moves_count,
        won,
        duration,
        created_at
      FROM game2048_scores
      WHERE player_id = ?
      ORDER BY created_at DESC
      LIMIT 10
    `, [userId]);

    res.json({
      success: true,
      data: {
        stats: stats[0],
        rank: ranking[0].rank,
        recentGames
      }
    });
  } catch (error) {
    console.error('Error obteniendo estadísticas de usuario:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener estadísticas del usuario'
    });
  }
};

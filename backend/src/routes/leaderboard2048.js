/**
 * Rutas de leaderboard para 2048
 */

const express = require('express');
const router = express.Router();
const leaderboard2048Controller = require('../controllers/leaderboard2048Controller');
const { rateLimiter } = require('../middleware/rateLimiter');

// Aplicar rate limiting a todas las rutas
router.use(rateLimiter);

/**
 * GET /api/leaderboard2048/global
 * Obtener el leaderboard global (top jugadores por puntuación total)
 */
router.get('/global', leaderboard2048Controller.getGlobalLeaderboard);

/**
 * GET /api/leaderboard2048/best-scores
 * Obtener las mejores puntuaciones individuales
 */
router.get('/best-scores', leaderboard2048Controller.getBestScores);

/**
 * POST /api/leaderboard2048/submit-score
 * Registrar una nueva puntuación
 */
router.post('/submit-score', leaderboard2048Controller.submitScore);

/**
 * GET /api/leaderboard2048/user/:userId
 * Obtener estadísticas de un usuario específico
 */
router.get('/user/:userId', leaderboard2048Controller.getUserStats);

module.exports = router;

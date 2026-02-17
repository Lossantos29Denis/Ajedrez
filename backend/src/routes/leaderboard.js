/**
 * Rutas para leaderboard
 */

const express = require('express');
const router = express.Router();
const leaderboardController = require('../controllers/leaderboardController');
const { rateLimiter } = require('../middleware/rateLimiter');

// Aplicar rate limiting
router.use(rateLimiter);

/**
 * GET /api/leaderboard
 * Obtener tabla de clasificación
 * Query params: timeframe (daily|weekly|monthly|all-time), limit (default: 100)
 */
router.get('/', leaderboardController.getLeaderboard);

/**
 * POST /api/leaderboard/rebuild
 * Reconstruir cache del leaderboard (admin only)
 */
router.post('/rebuild', leaderboardController.rebuildLeaderboard);

module.exports = router;

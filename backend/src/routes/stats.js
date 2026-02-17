/**
 * Rutas para gestión de estadísticas
 */

const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');
const { validateSync, validateMatch, validatePlayerId } = require('../middleware/validator');
const { rateLimiter } = require('../middleware/rateLimiter');

// Aplicar rate limiting a todas las rutas
router.use(rateLimiter);

/**
 * POST /api/stats/sync
 * Sincronizar estadísticas del jugador
 */
router.post('/sync', validateSync, statsController.syncPlayerStats);

/**
 * POST /api/stats/matches
 * Registrar nueva partida
 */
router.post('/matches', validateMatch, statsController.submitMatch);

/**
 * GET /api/stats/:playerId
 * Obtener estadísticas de un jugador
 */
router.get('/:playerId', validatePlayerId, statsController.getPlayerStats);

/**
 * GET /api/stats/:playerId/matches
 * Obtener historial de partidas
 */
router.get('/:playerId/matches', validatePlayerId, statsController.getMatchHistory);

/**
 * DELETE /api/stats/:playerId
 * Eliminar todos los datos de un jugador (GDPR)
 */
router.delete('/:playerId', validatePlayerId, statsController.deletePlayerData);

module.exports = router;

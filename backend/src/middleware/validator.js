/**
 * Middleware de validación usando Joi
 */

const Joi = require('joi');

// Schema para sincronización de stats
const syncSchema = Joi.object({
  playerId: Joi.string().uuid().required(),
  stats: Joi.object({
    username: Joi.string().max(50).optional(),
    totalGames: Joi.number().integer().min(0).optional(),
    wins: Joi.number().integer().min(0).optional(),
    losses: Joi.number().integer().min(0).optional(),
    draws: Joi.number().integer().min(0).optional(),
    winRate: Joi.number().min(0).max(100).optional(),
    pvpGames: Joi.number().integer().min(0).optional(),
    pvpWins: Joi.number().integer().min(0).optional(),
    pvpLosses: Joi.number().integer().min(0).optional(),
    pvpDraws: Joi.number().integer().min(0).optional(),
    pvpWinRate: Joi.number().min(0).max(100).optional(),
    pvpCheckmates: Joi.number().integer().min(0).optional(),
    pvpTimeouts: Joi.number().integer().min(0).optional(),
    pvpResignations: Joi.number().integer().min(0).optional(),
    aiGames: Joi.number().integer().min(0).optional(),
    aiWins: Joi.number().integer().min(0).optional(),
    aiLosses: Joi.number().integer().min(0).optional(),
    aiDraws: Joi.number().integer().min(0).optional(),
    aiWinRate: Joi.number().min(0).max(100).optional(),
    aiCheckmates: Joi.number().integer().min(0).optional(),
    aiTimeouts: Joi.number().integer().min(0).optional(),
    aiResignations: Joi.number().integer().min(0).optional(),
    totalPlayTime: Joi.number().integer().min(0).optional(),
    averageGameDuration: Joi.number().integer().min(0).optional(),
    fastestWin: Joi.number().integer().min(0).allow(null).optional(),
    longestGame: Joi.number().integer().min(0).allow(null).optional(),
    currentStreak: Joi.number().integer().optional(),
    bestStreak: Joi.number().integer().min(0).optional(),
    rating: Joi.number().integer().min(0).max(3000).optional(),
    peakRating: Joi.number().integer().min(0).max(3000).optional()
  }).required(),
  matches: Joi.array().items(
    Joi.object({
      matchId: Joi.string().uuid().required(),
      mode: Joi.string().valid('pvp', 'ai').required(),
      result: Joi.string().valid('win', 'loss', 'draw').required(),
      endReason: Joi.string().valid('checkmate', 'timeout', 'resignation', 'stalemate', 'draw-agreement', 'insufficient-material').required(),
      playerColor: Joi.string().valid('white', 'black').required(),
      opponentName: Joi.string().max(50).allow(null).optional(),
      opponentId: Joi.string().uuid().allow(null).optional(),
      aiDifficulty: Joi.number().integer().min(1).max(10).allow(null).optional(),
      duration: Joi.number().integer().min(0).required(),
      startTime: Joi.date().iso().required(),
      endTime: Joi.date().iso().required(),
      totalMoves: Joi.number().integer().min(0).required(),
      openingName: Joi.string().max(100).allow(null).optional(),
      finalFEN: Joi.string().allow(null).optional(),
      pgn: Joi.string().allow(null).optional(),
      ratingBefore: Joi.number().integer().allow(null).optional(),
      ratingAfter: Joi.number().integer().allow(null).optional(),
      ratingChange: Joi.number().integer().allow(null).optional()
    })
  ).optional(),
  lastSync: Joi.date().iso().allow(null).optional()
});

// Schema para registro de partida individual
const matchSchema = Joi.object({
  playerId: Joi.string().uuid().required(),
  matchId: Joi.string().uuid().optional(),
  mode: Joi.string().valid('pvp', 'ai').required(),
  result: Joi.string().valid('win', 'loss', 'draw').required(),
  endReason: Joi.string().valid('checkmate', 'timeout', 'resignation', 'stalemate', 'draw-agreement', 'insufficient-material').required(),
  playerColor: Joi.string().valid('white', 'black').required(),
  opponentName: Joi.string().max(50).allow(null).optional(),
  opponentId: Joi.string().uuid().allow(null).optional(),
  aiDifficulty: Joi.number().integer().min(1).max(10).allow(null).optional(),
  duration: Joi.number().integer().min(0).required(),
  startTime: Joi.date().iso().required(),
  endTime: Joi.date().iso().required(),
  totalMoves: Joi.number().integer().min(0).required(),
  openingName: Joi.string().max(100).allow(null).optional(),
  finalFEN: Joi.string().allow(null).optional(),
  pgn: Joi.string().allow(null).optional(),
  ratingBefore: Joi.number().integer().allow(null).optional(),
  ratingAfter: Joi.number().integer().allow(null).optional(),
  ratingChange: Joi.number().integer().allow(null).optional()
});

// Schema para validación de playerId en params
const playerIdSchema = Joi.object({
  playerId: Joi.string().uuid().required()
});

/**
 * Middleware para validar sincronización
 */
exports.validateSync = (req, res, next) => {
  const { error } = syncSchema.validate(req.body, { abortEarly: false });
  
  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Validation error',
      details: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message
      }))
    });
  }
  
  next();
};

/**
 * Middleware para validar registro de partida
 */
exports.validateMatch = (req, res, next) => {
  const { error } = matchSchema.validate(req.body, { abortEarly: false });
  
  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Validation error',
      details: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message
      }))
    });
  }
  
  next();
};

/**
 * Middleware para validar playerId en params
 */
exports.validatePlayerId = (req, res, next) => {
  const { error } = playerIdSchema.validate(req.params);
  
  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Invalid player ID',
      details: error.details.map(d => d.message)
    });
  }
  
  next();
};

// Schema para registro de usuario
const registerSchema = Joi.object({
  username: Joi.string().min(3).max(50).required(),
  email: Joi.string().email().allow(null, '').optional(),
  password: Joi.string().min(6).required()
}).options({ stripUnknown: true });

// Schema para login
const loginSchema = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required()
});

/**
 * Middleware para validar registro
 */
exports.validateRegister = (req, res, next) => {
  const { error } = registerSchema.validate(req.body, { abortEarly: false });
  
  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Validation error',
      details: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message
      }))
    });
  }
  
  next();
};

/**
 * Middleware para validar login
 */
exports.validateLogin = (req, res, next) => {
  const { error } = loginSchema.validate(req.body, { abortEarly: false });
  
  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Validation error',
      details: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message
      }))
    });
  }
  
  next();
};

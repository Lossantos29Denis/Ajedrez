/**
 * Middleware de rate limiting
 */

const rateLimit = require('express-rate-limit');

/**
 * Rate limiter general para todas las rutas
 */
exports.rateLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutos por defecto
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // 100 requests por ventana
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: 'Check Retry-After header'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: 'Too many requests',
      message: 'You have exceeded the rate limit. Please try again later.',
      retryAfter: req.rateLimit.resetTime
    });
  }
});

/**
 * Rate limiter más estricto para operaciones sensibles
 */
exports.strictRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10, // Solo 10 requests
  message: {
    success: false,
    error: 'Too many sensitive operations from this IP',
    retryAfter: 'Check Retry-After header'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Rate limiter para operaciones de lectura (más permisivo)
 */
exports.readRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 60, // 60 requests por minuto
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Rate limiter para operaciones de escritura (más restrictivo)
 */
exports.writeRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 20, // 20 requests por minuto
  standardHeaders: true,
  legacyHeaders: false
});

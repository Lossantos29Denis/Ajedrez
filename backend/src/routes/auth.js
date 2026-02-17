/**
 * Rutas de autenticación
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validateRegister, validateLogin } = require('../middleware/validator');
const { strictRateLimiter } = require('../middleware/rateLimiter');

// Rate limiting estricto para autenticación
router.use(strictRateLimiter);

/**
 * POST /api/auth/register
 * Registrar nuevo usuario
 */
router.post('/register', validateRegister, authController.register);

/**
 * POST /api/auth/login
 * Login de usuario
 */
router.post('/login', validateLogin, authController.login);

/**
 * GET /api/auth/check/:username
 * Verificar si un username existe
 */
router.get('/check/:username', authController.checkUsername);

/**
 * GET /api/auth/profile/:playerId
 * Obtener perfil de usuario
 */
router.get('/profile/:playerId', authController.getProfile);

module.exports = router;

/**
 * Controlador de Autenticación
 * 
 * 🔐 SEGURIDAD DE CONTRASEÑAS:
 * - Las contraseñas NUNCA se guardan en texto plano
 * - Se utiliza bcrypt (bcryptjs) para hashear las contraseñas
 * - bcrypt genera un hash único usando un salt aleatorio
 * - Cada hash incluye el salt, por lo que es imposible revertir
 * - El salt round es 10 (2^10 = 1024 iteraciones)
 * 
 * Proceso de registro:
 * 1. Usuario envía contraseña en texto plano vía HTTPS
 * 2. bcrypt.genSalt(10) genera un salt aleatorio
 * 3. bcrypt.hash(password, salt) crea el hash
 * 4. Solo el hash se guarda en la BD (columna password_hash)
 * 
 * Proceso de login:
 * 1. Usuario envía contraseña en texto plano vía HTTPS
 * 2. bcrypt.compare(password, hash) verifica sin revertir el hash
 * 3. Devuelve true/false según coincidencia
 * 
 * Ejemplo de hash bcrypt:
 * Contraseña: "miPassword123"
 * Hash guardado: "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');

/**
 * Registrar nuevo usuario
 */
const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validar campos requeridos
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: 'Username and password are required',
      });
    }

    // Validar longitud de username
    if (username.length < 3 || username.length > 50) {
      return res.status(400).json({
        success: false,
        error: 'Username must be between 3 and 50 characters',
      });
    }

    // Validar longitud de password
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters',
      });
    }

    // Validar formato de email si se proporciona
    if (email && email.trim() !== '') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid email format',
        });
      }
    }

    // Verificar si el usuario ya existe
    const existingUser = await query(
      'SELECT player_id FROM players WHERE username = ? OR (email IS NOT NULL AND email = ?)',
      [username, email || null]
    );

    if (existingUser.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'Username or email already exists',
      });
    }

    // Hash de la contraseña
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Crear nuevo usuario
    const playerId = uuidv4();
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

    await query(
      `INSERT INTO players (
        player_id, username, email, password_hash, 
        rating, peak_rating, created_at, last_played
      ) VALUES (?, ?, ?, ?, 1200, 1200, ?, ?)`,
      [playerId, username, email || null, passwordHash, now, now]
    );

    // Obtener datos del usuario creado (sin password)
    const newUser = await query(
      `SELECT 
        player_id, username, email, rating, 
        total_games, wins, losses, draws, win_rate,
        created_at, last_played
      FROM players WHERE player_id = ?`,
      [playerId]
    );

    // Generar JWT token
    const token = jwt.sign(
      { 
        player_id: playerId, 
        username: username,
        rating: 1200
      },
      process.env.JWT_SECRET || 'default_secret_key',
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: newUser[0],
      token: token,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};

/**
 * Login de usuario
 */
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validar campos requeridos
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: 'Username and password are required',
      });
    }

    // Buscar usuario
    const users = await query(
      'SELECT * FROM players WHERE username = ?',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid username or password',
      });
    }

    const user = users[0];

    // Verificar contraseña
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Invalid username or password',
      });
    }

    // Actualizar última vez jugado
    await query(
      'UPDATE players SET last_played = CURRENT_TIMESTAMP WHERE player_id = ?',
      [user.player_id]
    );

    // Retornar datos del usuario (sin password)
    const { password_hash, ...userWithoutPassword } = user;

    // Generar JWT token
    const token = jwt.sign(
      { 
        player_id: user.player_id, 
        username: user.username,
        rating: user.rating
      },
      process.env.JWT_SECRET || 'default_secret_key',
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      user: userWithoutPassword,
      token: token,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};

/**
 * Verificar si un usuario existe
 */
const checkUsername = async (req, res) => {
  try {
    const { username } = req.params;

    const users = await query(
      'SELECT player_id FROM players WHERE username = ?',
      [username]
    );

    res.json({
      success: true,
      exists: users.length > 0,
    });
  } catch (error) {
    console.error('Check username error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};

/**
 * Obtener perfil de usuario
 */
const getProfile = async (req, res) => {
  try {
    const { playerId } = req.params;

    const users = await query(
      `SELECT 
        player_id, username, email, avatar_url,
        rating, peak_rating,
        total_games, wins, losses, draws, win_rate,
        pvp_games, pvp_wins, pvp_losses, pvp_draws, pvp_win_rate,
        ai_games, ai_wins, ai_losses, ai_draws, ai_win_rate,
        total_play_time, average_game_duration,
        current_streak, best_streak,
        created_at, last_played, country
      FROM players WHERE player_id = ?`,
      [playerId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    res.json({
      success: true,
      user: users[0],
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};

module.exports = {
  register,
  login,
  checkUsername,
  getProfile,
};

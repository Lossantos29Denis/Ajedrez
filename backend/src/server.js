/**
 * Servidor principal Express
 */

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
require('dotenv').config();

const { createPool, testConnection } = require('./config/database');
const { setupSocketServer } = require('./config/socket');
const statsRoutes = require('./routes/stats');
const leaderboardRoutes = require('./routes/leaderboard');
const leaderboard2048Routes = require('./routes/leaderboard2048');
const authRoutes = require('./routes/auth');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// ============================================
// MIDDLEWARE
// ============================================

// Seguridad
app.use(helmet());

// CORS
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',') 
  : ['http://localhost:19000', 'http://localhost:19006'];

app.use(cors({
  origin: (origin, callback) => {
    // Permitir requests sin origin (mobile apps, Postman)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// Comprimir respuestas
app.use(compression());

// Parsear JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// ============================================
// RUTAS
// ============================================

// Ruta de health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/leaderboard2048', leaderboard2048Routes);

// Ruta 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// Error handler global
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// ============================================
// INICIO DEL SERVIDOR
// ============================================

const startServer = async () => {
  try {
    // Crear pool de conexiones
    console.log('Creating database connection pool...');
    createPool();
    
    // Probar conexión
    console.log('Testing database connection...');
    await testConnection();
    console.log('✅ Database connected successfully');

    // Configurar Socket.io
    console.log('Setting up Socket.io server...');
    setupSocketServer(server);
    console.log('✅ Socket.io server configured');

    // Iniciar servidor
    server.listen(PORT, () => {
      console.log('\n==============================================');
      console.log(`🚀 Chess Stats API Server`);
      console.log(`==============================================`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`Server running on port: ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
      console.log(`API Base URL: http://localhost:${PORT}/api`);
      console.log(`WebSocket URL: ws://localhost:${PORT}`);
      console.log('📋 Available endpoints:');
      console.log('  GET  /health');
      console.log('  POST /api/auth/register');
      console.log('  POST /api/auth/login');
      console.log('  GET  /api/auth/check/:username');
      console.log('  GET  /api/auth/profile/:playerId');
      console.log('  POST /api/stats/sync');
      console.log('  POST /api/stats/matches');
      console.log('  GET  /api/stats/:playerId');
      console.log('  GET  /api/stats/:playerId/matches');
      console.log('  GET  /api/leaderboard');
      console.log('  POST /api/leaderboard/rebuild');
      console.log('🎮 Multiplayer:');
      console.log('  Socket.io enabled for real-time chess matches');
      console.log('==============================================\n');
      console.log('==============================================\n');
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Manejo de cierre graceful
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  const { closePool } = require('./config/database');
  await closePool();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing HTTP server');
  const { closePool } = require('./config/database');
  await closePool();
  process.exit(0);
});

// Iniciar servidor
startServer();

module.exports = app;

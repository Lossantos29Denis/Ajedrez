/**
 * Socket.io Server para Multijugador de Ajedrez
 * Gestiona conexiones en tiempo real, matchmaking y partidas
 */

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { Chess } = require('chess.js');

// Estado del servidor
const waitingPlayers = new Map(); // Jugadores en cola de espera
const activeGames = new Map(); // Partidas activas (roomId -> gameState)
const playerRooms = new Map(); // playerId -> roomId

/**
 * Configurar Socket.io
 */
function setupSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : ['http://localhost:19000'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] ✅ Cliente conectado: ${socket.id}`);

    // Función helper para emitir estadísticas del servidor
    const broadcastServerStats = () => {
      const stats = {
        connectedPlayers: io.sockets.sockets.size,
        playersInQueue: waitingPlayers.size,
        activeGames: activeGames.size,
      };
      io.emit('server:stats', stats);
      console.log(`[Socket] 📊 Stats: ${stats.connectedPlayers} conectados, ${stats.playersInQueue} en cola, ${stats.activeGames} partidas`);
    };

    // ============================================
    // AUTENTICACIÓN
    // ============================================
    
    socket.on('auth', (authData, callback) => {
      try {
        // Verificar si viene con token JWT
        if (authData.token) {
          const decoded = jwt.verify(authData.token, process.env.JWT_SECRET || 'default_secret_key');
          
          socket.userId = decoded.player_id;
          socket.username = decoded.username;
          socket.rating = decoded.rating || 1200;
          
          console.log(`[Socket] 🔐 Usuario autenticado con JWT: ${socket.username} (${socket.userId})`);
          
          // Emitir estadísticas actualizadas a todos
          broadcastServerStats();
          
          // Responder con callback
          if (callback) {
            callback({ success: true, message: 'Autenticación exitosa' });
          }
        } 
        // Soporte legacy: autenticación con datos de usuario directos
        else if (authData.player_id) {
          socket.userId = authData.player_id;
          socket.username = authData.username;
          socket.rating = authData.rating || 1200;
          
          console.log(`[Socket] 🔐 Usuario autenticado (legacy): ${socket.username} (${socket.userId})`);
          
          // Emitir estadísticas actualizadas a todos
          broadcastServerStats();
          
          // Responder con callback
          if (callback) {
            callback({ success: true, message: 'Autenticación exitosa' });
          }
        } else {
          // Error: no hay token ni datos
          if (callback) {
            callback({ success: false, error: 'Token o datos de usuario requeridos' });
          }
        }
      } catch (error) {
        console.error(`[Socket] ❌ Error de autenticación:`, error.message);
        
        // Error: token inválido
        if (callback) {
          callback({ success: false, error: 'Token inválido o expirado' });
        }
      }
    });

    // ============================================
    // MATCHMAKING
    // ============================================
    
    socket.on('matchmaking:join', (preferences = {}) => {
      if (!socket.userId) {
        socket.emit('error', { message: 'Debes autenticarte primero' });
        return;
      }

      // Verificar si ya está en una partida
      if (playerRooms.has(socket.userId)) {
        socket.emit('error', { message: 'Ya estás en una partida' });
        return;
      }

      console.log(`[Matchmaking] 🔍 ${socket.username} buscando partida...`);
      
      // Agregar a la cola de espera
      waitingPlayers.set(socket.userId, {
        socketId: socket.id,
        userId: socket.userId,
        username: socket.username,
        rating: socket.rating,
        preferences,
        timestamp: Date.now(),
      });

      socket.emit('matchmaking:searching');

      // Emitir estadísticas actualizadas en tiempo real
      broadcastServerStats();

      // Intentar emparejar inmediatamente
      tryMatchmaking();
    });

    socket.on('matchmaking:cancel', () => {
      if (waitingPlayers.has(socket.userId)) {
        waitingPlayers.delete(socket.userId);
        console.log(`[Matchmaking] ❌ ${socket.username} canceló la búsqueda`);
        socket.emit('matchmaking:cancelled');
        
        // Emitir estadísticas actualizadas en tiempo real
        broadcastServerStats();
      }
    });

    // ============================================
    // JUEGO
    // ============================================
    
    socket.on('game:move', (moveData) => {
      const roomId = playerRooms.get(socket.userId);
      if (!roomId) {
        socket.emit('error', { message: 'No estás en ninguna partida' });
        return;
      }

      const game = activeGames.get(roomId);
      if (!game) {
        socket.emit('error', { message: 'Partida no encontrada' });
        return;
      }

      // Verificar turno
      const isWhite = game.white.userId === socket.userId;
      const currentTurn = game.fen.split(' ')[1]; // 'w' o 'b'
      
      if ((isWhite && currentTurn !== 'w') || (!isWhite && currentTurn !== 'b')) {
        socket.emit('error', { message: 'No es tu turno' });
        return;
      }

      // Actualizar estado del juego
      game.fen = moveData.fen;
      game.history.push(moveData.move);
      game.lastMove = Date.now();

      console.log(`[Game] 🎮 Movimiento en ${roomId}:`, JSON.stringify(moveData.move));

      // Enviar movimiento al oponente con gameId incluido
      const opponentId = isWhite ? game.black.socketId : game.white.socketId;
      io.to(opponentId).emit('game:move', {
        gameId: roomId,
        move: moveData.move,
        fen: moveData.fen,
      });
      
      console.log(`[Game] ✉️ Movimiento enviado al oponente ${opponentId}`);

      // Verificar condiciones de empate automático
      try {
        const chessInstance = new Chess(game.fen);
        
        // Ahogado (stalemate)
        if (chessInstance.isStalemate()) {
          console.log(`[Game] 🤝 Empate por ahogado en ${roomId}`);
          io.to(game.white.socketId).emit('game:end', {
            gameId: roomId,
            reason: 'stalemate',
            winner: null,
          });
          io.to(game.black.socketId).emit('game:end', {
            gameId: roomId,
            reason: 'stalemate',
            winner: null,
          });
          endGame(roomId);
          return;
        }
        
        // Material insuficiente
        if (chessInstance.isInsufficientMaterial()) {
          console.log(`[Game] 🤝 Empate por material insuficiente en ${roomId}`);
          io.to(game.white.socketId).emit('game:end', {
            gameId: roomId,
            reason: 'insufficient-material',
            winner: null,
          });
          io.to(game.black.socketId).emit('game:end', {
            gameId: roomId,
            reason: 'insufficient-material',
            winner: null,
          });
          endGame(roomId);
          return;
        }
        
        // Triple repetición
        if (chessInstance.isThreefoldRepetition()) {
          console.log(`[Game] 🤝 Empate por triple repetición en ${roomId}`);
          io.to(game.white.socketId).emit('game:end', {
            gameId: roomId,
            reason: 'threefold-repetition',
            winner: null,
          });
          io.to(game.black.socketId).emit('game:end', {
            gameId: roomId,
            reason: 'threefold-repetition',
            winner: null,
          });
          endGame(roomId);
          return;
        }
        
        // Regla de 50 movimientos
        if (chessInstance.isDraw()) {
          console.log(`[Game] 🤝 Empate por regla de 50 movimientos en ${roomId}`);
          io.to(game.white.socketId).emit('game:end', {
            gameId: roomId,
            reason: 'fifty-move-rule',
            winner: null,
          });
          io.to(game.black.socketId).emit('game:end', {
            gameId: roomId,
            reason: 'fifty-move-rule',
            winner: null,
          });
          endGame(roomId);
          return;
        }
      } catch (error) {
        console.error(`[Game] ❌ Error verificando condiciones de empate:`, error.message);
      }
    });

    socket.on('game:resign', () => {
      const roomId = playerRooms.get(socket.userId);
      if (!roomId) return;

      const game = activeGames.get(roomId);
      if (!game) return;

      const isWhite = game.white.userId === socket.userId;
      const winner = isWhite ? game.black : game.white;
      const resignedPlayer = isWhite ? game.white : game.black;

      console.log(`[Game] 🏳️ ${socket.username} se rindió en ${roomId}`);

      // Notificar a ambos jugadores con información sobre quién se rindió
      io.to(game.white.socketId).emit('game:end', {
        gameId: roomId,
        reason: 'resignation',
        winner: winner.username,
        winnerId: winner.userId,
        resignedPlayer: resignedPlayer.username,
        resignedPlayerId: resignedPlayer.userId,
      });
      io.to(game.black.socketId).emit('game:end', {
        gameId: roomId,
        reason: 'resignation',
        winner: winner.username,
        winnerId: winner.userId,
        resignedPlayer: resignedPlayer.username,
        resignedPlayerId: resignedPlayer.userId,
      });

      // Limpiar
      endGame(roomId);
    });

    socket.on('game:draw_offer', () => {
      const roomId = playerRooms.get(socket.userId);
      if (!roomId) return;

      const game = activeGames.get(roomId);
      if (!game) return;

      const isWhite = game.white.userId === socket.userId;
      const opponentId = isWhite ? game.black.socketId : game.white.socketId;

      io.to(opponentId).emit('game:draw_offered', {
        from: socket.username,
      });
    });

    socket.on('game:draw_response', (response) => {
      const roomId = playerRooms.get(socket.userId);
      if (!roomId) return;

      const game = activeGames.get(roomId);
      if (!game) return;

      if (response.accepted) {
        console.log(`[Game] 🤝 Empate acordado en ${roomId}`);
        
        io.to(game.white.socketId).emit('game:end', {
          gameId: roomId,
          reason: 'draw-agreement',
          winner: null,
        });
        io.to(game.black.socketId).emit('game:end', {
          gameId: roomId,
          reason: 'draw-agreement',
          winner: null,
        });

        endGame(roomId);
      } else {
        const isWhite = game.white.userId === socket.userId;
        const opponentId = isWhite ? game.black.socketId : game.white.socketId;
        io.to(opponentId).emit('game:draw_declined');
      }
    });

    // ============================================
    // DESCONEXIÓN
    // ============================================
    
    socket.on('disconnect', () => {
      console.log(`[Socket] ❌ Cliente desconectado: ${socket.id}`);

      // Remover de matchmaking
      if (socket.userId && waitingPlayers.has(socket.userId)) {
        waitingPlayers.delete(socket.userId);
      }

      // Manejar desconexión en partida activa
      if (socket.userId && playerRooms.has(socket.userId)) {
        const roomId = playerRooms.get(socket.userId);
        const game = activeGames.get(roomId);
        
        if (game) {
          const isWhite = game.white.userId === socket.userId;
          const opponent = isWhite ? game.black : game.white;
          
          console.log(`[Game] 📡 ${socket.username} desconectado de ${roomId}`);
          
          // Notificar al oponente
          io.to(opponent.socketId).emit('game:opponent_disconnected', {
            gameId: roomId,
            username: socket.username,
            countdown: 30,
          });

          // Esperar 30 segundos antes de terminar el juego
          setTimeout(() => {
            if (activeGames.has(roomId)) {
              io.to(opponent.socketId).emit('game:end', {
                gameId: roomId,
                reason: 'disconnect',
                winner: opponent.username,
                winnerId: opponent.userId,
              });
              endGame(roomId);
            }
          }, 30000);
        }
      }

      // Emitir estadísticas actualizadas a todos después de desconexión
      setTimeout(() => {
        const stats = {
          connectedPlayers: io.sockets.sockets.size,
          playersInQueue: waitingPlayers.size,
          activeGames: activeGames.size,
        };
        io.emit('server:stats', stats);
      }, 100);
    });
  });

  // ============================================
  // FUNCIONES AUXILIARES
  // ============================================
  
  function tryMatchmaking() {
    if (waitingPlayers.size < 2) return;

    const players = Array.from(waitingPlayers.values());
    
    // Emparejar los dos primeros jugadores (puedes mejorar esto con rating)
    const player1 = players[0];
    const player2 = players[1];

    // Crear partida
    const roomId = `game_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const isPlayer1White = Math.random() < 0.5;

    const gameState = {
      roomId,
      white: isPlayer1White ? player1 : player2,
      black: isPlayer1White ? player2 : player1,
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      history: [],
      startTime: Date.now(),
      lastMove: Date.now(),
    };

    activeGames.set(roomId, gameState);
    playerRooms.set(player1.userId, roomId);
    playerRooms.set(player2.userId, roomId);

    // Remover de cola de espera
    waitingPlayers.delete(player1.userId);
    waitingPlayers.delete(player2.userId);

    console.log(`[Matchmaking] ✅ Partida creada: ${roomId}`);
    console.log(`  Blancas: ${gameState.white.username}`);
    console.log(`  Negras: ${gameState.black.username}`);

    // Notificar a ambos jugadores
    const matchData1 = {
      gameId: roomId,
      opponentId: player2.userId,
      opponentUsername: player2.username,
      opponentRating: player2.rating,
      yourColor: isPlayer1White ? 'white' : 'black',
    };

    const matchData2 = {
      gameId: roomId,
      opponentId: player1.userId,
      opponentUsername: player1.username,
      opponentRating: player1.rating,
      yourColor: isPlayer1White ? 'black' : 'white',
    };

    io.to(player1.socketId).emit('match_found', matchData1);
    io.to(player2.socketId).emit('match_found', matchData2);

    // Emitir estadísticas actualizadas
    const io_instance = io;
    setTimeout(() => {
      const stats = {
        connectedPlayers: io_instance.sockets.sockets.size,
        playersInQueue: waitingPlayers.size,
        activeGames: activeGames.size,
      };
      io_instance.emit('server:stats', stats);
      console.log(`[Socket] 📊 Stats actualizadas: ${stats.connectedPlayers} conectados, ${stats.playersInQueue} en cola, ${stats.activeGames} partidas`);
    }, 100);

    // Continuar emparejando si quedan más jugadores
    if (waitingPlayers.size >= 2) {
      setTimeout(tryMatchmaking, 100);
    }
  }

  function endGame(roomId) {
    const game = activeGames.get(roomId);
    if (!game) return;

    playerRooms.delete(game.white.userId);
    playerRooms.delete(game.black.userId);
    activeGames.delete(roomId);

    console.log(`[Game] 🏁 Partida finalizada: ${roomId}`);
    
    // Emitir estadísticas actualizadas en tiempo real
    const stats = {
      connectedPlayers: io.sockets.sockets.size,
      playersInQueue: waitingPlayers.size,
      activeGames: activeGames.size,
    };
    io.emit('server:stats', stats);
  }

  return io;
}

module.exports = { setupSocketServer };

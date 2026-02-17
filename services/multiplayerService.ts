/**
 * Servicio de Multijugador con Socket.io
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { io, Socket } from 'socket.io-client';

// URL del servidor Socket.io
const SOCKET_URL = 'http://nasdenis.synology.me:3000';

// Tipos de eventos
export interface MatchFoundData {
  gameId: string;
  opponentId: string;
  opponentUsername: string;
  opponentRating: number;
  yourColor: 'white' | 'black';
}

export interface GameMoveData {
  gameId: string;
  move: {
    from: string;
    to: string;
    promotion?: string;
  };
  fen: string;
  turn: 'white' | 'black';
}

export interface GameEndData {
  gameId: string;
  winner: 'white' | 'black' | 'draw' | null;
  reason: 'checkmate' | 'resignation' | 'draw-agreement' | 'timeout' | 'disconnect' | 'stalemate' | 'insufficient-material' | 'threefold-repetition' | 'fifty-move-rule';
  resignedPlayer?: string; // Nombre del jugador que se rindió
  resignedPlayerId?: string; // ID del jugador que se rindió
  winnerId?: string;
}

export interface OpponentDisconnectedData {
  gameId: string;
  canClaimWin: boolean;
  countdown: number;
}

export interface DrawOfferData {
  gameId: string;
  fromPlayer: string;
}

export interface ServerStats {
  connectedPlayers: number;
  playersInQueue: number;
  activeGames: number;
}

class MultiplayerService {
  private socket: Socket | null = null;
  private connected: boolean = false;
  private authenticated: boolean = false;
  private listeners: Map<string, Function[]> = new Map();

  constructor() {
    // Inicialización
  }

  /**
   * Conectar al servidor Socket.io
   */
  async connect(): Promise<boolean> {
    if (this.socket && this.connected) {
      console.log('[Multiplayer] Already connected');
      return true;
    }

    try {
      // Obtener token de autenticación
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }

      console.log('[Multiplayer] Connecting to', SOCKET_URL);

      // Crear conexión Socket.io
      this.socket = io(SOCKET_URL, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        timeout: 10000,
      });

      // Configurar eventos de conexión
      return new Promise((resolve, reject) => {
        if (!this.socket) {
          reject(new Error('Socket not initialized'));
          return;
        }

        // Evento: Conectado
        this.socket.on('connect', () => {
          console.log('[Multiplayer] Connected to server');
          this.connected = true;
          
          console.log('[Multiplayer] Sending auth with token...');
          
          // Autenticarse
          this.socket?.emit('auth', { token }, (response: any) => {
            console.log('[Multiplayer] Auth callback received:', response);
            
            if (response && response.success) {
              console.log('[Multiplayer] Authenticated successfully');
              this.authenticated = true;
              this.setupEventListeners();
              resolve(true);
            } else {
              console.error('[Multiplayer] Authentication failed:', response?.error || 'No response');
              this.disconnect();
              reject(new Error(response?.error || 'Authentication failed'));
            }
          });
        });

        // Evento: Error de conexión
        this.socket.on('connect_error', (error: Error) => {
          console.error('[Multiplayer] Connection error:', error.message);
          this.connected = false;
          this.authenticated = false;
          reject(error);
        });

        // Evento: Desconectado
        this.socket.on('disconnect', (reason: string) => {
          console.log('[Multiplayer] Disconnected:', reason);
          this.connected = false;
          this.authenticated = false;
          this.emit('disconnected', { reason });
        });

        // Timeout de conexión
        setTimeout(() => {
          if (!this.authenticated) {
            reject(new Error('Connection timeout'));
          }
        }, 15000);
      });

    } catch (error) {
      console.error('[Multiplayer] Connect error:', error);
      return false;
    }
  }

  /**
   * Desconectar del servidor
   */
  disconnect(): void {
    if (this.socket) {
      console.log('[Multiplayer] Disconnecting...');
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
      this.authenticated = false;
      this.listeners.clear();
    }
  }

  /**
   * Configurar listeners de eventos del servidor
   */
  private setupEventListeners(): void {
    if (!this.socket) return;

    // Match encontrado
    this.socket.on('match_found', (data: MatchFoundData) => {
      console.log('[Multiplayer] Match found:', data);
      this.emit('match_found', data);
    });

    // Movimiento recibido
    this.socket.on('game:move', (data: GameMoveData) => {
      console.log('[Multiplayer] Move received:', data);
      this.emit('game_move', data);
    });

    // Juego terminado
    this.socket.on('game:end', (data: GameEndData) => {
      console.log('[Multiplayer] Game ended:', data);
      this.emit('game_end', data);
    });

    // Oponente desconectado
    this.socket.on('opponent_disconnected', (data: OpponentDisconnectedData) => {
      console.log('[Multiplayer] Opponent disconnected:', data);
      this.emit('opponent_disconnected', data);
    });

    // Oponente reconectado
    this.socket.on('opponent_reconnected', (data: { gameId: string }) => {
      console.log('[Multiplayer] Opponent reconnected:', data);
      this.emit('opponent_reconnected', data);
    });

    // Oferta de tablas
    this.socket.on('draw_offer', (data: DrawOfferData) => {
      console.log('[Multiplayer] Draw offer received:', data);
      this.emit('draw_offer', data);
    });

    // Respuesta a oferta de tablas
    this.socket.on('draw_response', (data: { gameId: string; accepted: boolean }) => {
      console.log('[Multiplayer] Draw response:', data);
      this.emit('draw_response', data);
    });

    // Estadísticas del servidor
    this.socket.on('server:stats', (data: ServerStats) => {
      console.log('[Multiplayer] Server stats:', data);
      this.emit('server_stats', data);
    });

    // Error
    this.socket.on('error', (error: { message: string }) => {
      console.error('[Multiplayer] Server error:', error);
      this.emit('error', error);
    });
  }

  /**
   * Unirse a la cola de matchmaking
   */
  joinMatchmaking(): void {
    if (!this.socket || !this.authenticated) {
      console.error('[Multiplayer] Not connected or authenticated');
      return;
    }

    console.log('[Multiplayer] Joining matchmaking...');
    this.socket.emit('matchmaking:join');
  }

  /**
   * Cancelar búsqueda de partida
   */
  cancelMatchmaking(): void {
    if (!this.socket) return;

    console.log('[Multiplayer] Canceling matchmaking...');
    this.socket.emit('matchmaking:cancel');
  }

  /**
   * Enviar movimiento
   */
  sendMove(gameId: string, move: { from: string; to: string; promotion?: string }, fen: string): void {
    if (!this.socket || !this.authenticated) {
      console.error('[Multiplayer] Not connected or authenticated');
      return;
    }

    console.log('[Multiplayer] Sending move:', move);
    this.socket.emit('game:move', { gameId, move, fen });
  }

  /**
   * Rendirse
   */
  resign(gameId: string): void {
    if (!this.socket) return;

    console.log('[Multiplayer] Resigning game:', gameId);
    this.socket.emit('game:resign', { gameId });
  }

  /**
   * Ofrecer tablas
   */
  offerDraw(gameId: string): void {
    if (!this.socket) return;

    console.log('[Multiplayer] Offering draw:', gameId);
    this.socket.emit('game:draw_offer', { gameId });
  }

  /**
   * Responder a oferta de tablas
   */
  respondToDraw(gameId: string, accept: boolean): void {
    if (!this.socket) return;

    console.log('[Multiplayer] Responding to draw offer:', accept);
    this.socket.emit('game:draw_response', { gameId, accept });
  }

  /**
   * Registrar listener para eventos
   */
  on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)?.push(callback);
  }

  /**
   * Remover listener
   */
  off(event: string, callback: Function): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      const index = eventListeners.indexOf(callback);
      if (index > -1) {
        eventListeners.splice(index, 1);
      }
    }
  }

  /**
   * Emitir evento a listeners locales
   */
  private emit(event: string, data: any): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => callback(data));
    }
  }

  /**
   * Verificar si está conectado
   */
  isConnected(): boolean {
    return this.connected && this.authenticated;
  }

  /**
   * Obtener instancia del socket
   */
  getSocket(): Socket | null {
    return this.socket;
  }
}

// Exportar instancia única (Singleton)
export const multiplayerService = new MultiplayerService();

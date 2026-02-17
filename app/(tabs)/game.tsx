// screens/GameScreen.tsx
import { useFocusEffect } from '@react-navigation/native';
import { Chess } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Alert,
    AppState,
    AppStateStatus,
    BackHandler,
    Modal,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions
} from 'react-native';
import Board from '../../components/chess/Board';
import { UserProfile } from '../../components/UserProfile';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';
import { useChessTimer } from '../../hooks/useChessTimer';
import { useGameConfig } from '../../hooks/useGameConfig';
import { useGameState } from '../../hooks/useGameState';
import { useStats } from '../../hooks/useStats';
import { multiplayerService } from '../../services/multiplayerService';
import { MatchRecord } from '../../types/stats';
import { generateUUID } from '../../utils/uuid';

export default function GameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Record<string, string>>();
  const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = useWindowDimensions();
  const { config } = useGameConfig();
  const { recordMatch, syncing: isSyncingStats, playerStats } = useStats(user?.player_id);
  const { user } = useAuth();

  const [showTimeOutModal, setShowTimeOutModal] = useState(false);
  const [timeOutPlayer, setTimeOutPlayer] = useState<'white' | 'black'>('white');
  const [isAITurn, setIsAITurn] = useState(false);
  const [gameStartTime] = useState(() => new Date());
  const [totalMoves, setTotalMoves] = useState(0);
  const playerColorRef = useRef<'white' | 'black'>('white');

  // Referencias para el estado de la app y el temporizador
  const appState = useRef(AppState.currentState);
  const isScreenFocusedRef = useRef(true);
  const pendingLoseFocusTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  
  // Modo de juego: multiplayer, ai, o pvp
  const gameMode = params.mode as 'multiplayer' | 'ai' | 'pvp' | undefined;
  const isMultiplayer = gameMode === 'multiplayer';
  const isVsAI = params.vsAI === 'true' || gameMode === 'ai';
  
  // Datos de partida multijugador
  const multiplayerGameId = params.gameId as string | undefined;
  const opponentUsername = params.opponentUsername as string | undefined;
  const opponentRating = params.opponentRating ? parseInt(params.opponentRating as string) : undefined;
  const playerColor = (params.playerColor as 'white' | 'black' | undefined) || 'white';
  
  // IMPORTANTE: Si viene el parámetro difficulty, usarlo. Si no, usar la configuración guardada.
  const aiDifficulty = useMemo(() => {
    if (params?.difficulty) {
      const parsedDifficulty = parseInt(params.difficulty as string, 10);
      // Validar que sea un número válido entre 1 y 5
      if (!isNaN(parsedDifficulty) && parsedDifficulty >= 1 && parsedDifficulty <= 5) {
        console.log(`[game] Using difficulty from params: ${parsedDifficulty}`);
        return parsedDifficulty;
      }
    }
    // Asegurar que siempre retorne un valor válido entre 1 y 5
    const configDifficulty = config.aiSettings.difficulty;
    const validDifficulty = (configDifficulty >= 1 && configDifficulty <= 5) ? configDifficulty : 2;
    console.log(`[game] Using difficulty from config: ${validDifficulty}`);
    return validDifficulty;
  }, [params?.difficulty, config.aiSettings.difficulty]);
  
  const aiDifficultyName = useMemo(() => {
    const names = ['Fácil', 'Medio', 'Difícil', 'Experto', 'Maestro'];
    // aiDifficulty es 1-indexed, array es 0-indexed
    return names[aiDifficulty - 1] || 'Medio';
  }, [aiDifficulty]);

  console.log('[game] mount - isMultiplayer=', isMultiplayer, 'isVsAI=', isVsAI, 'playerColor=', playerColor, 'params=', params);

  // Obtener el tipo de juego basado en los parámetros
  const gameType = isMultiplayer ? 'pvp' : (isVsAI ? 'ai' : 'pvp');
  
  // Inicializar playerColorRef
  useEffect(() => {
    if (isMultiplayer && playerColor) {
      playerColorRef.current = playerColor;
    }
  }, [isMultiplayer, playerColor]);

  // Estados separados para los temporizadores de cada modo - usando configuración
  const initialTime = config.timeSettings.initialTime;
  const increment = config.timeSettings.increment;

  // Callbacks estables para timeout
  const handleTimeout = useCallback(async (player: 'white' | 'black') => {
    setTimeOutPlayer(player);
    setShowTimeOutModal(true);
    
    // Registrar partida por timeout usando gameStateRef
    if (gameStateRef.current) {
      const winner = player === 'white' ? 'black' : 'white';
      const result: 'win' | 'loss' | 'draw' = winner === playerColorRef.current ? 'win' : 'loss';
      const gameDuration = Math.floor((Date.now() - gameStartTime.getTime()) / 1000);
      const now = new Date().toISOString();
      // Obtener movimientos del historial del juego
      const finalMoveCount = gameStateRef.current.game.history().length;
      console.log(`[game] Timeout - Movimientos totales: ${finalMoveCount}`);
      
      try {
        await recordMatch({
          matchId: generateUUID(),
          playerId: playerStats?.playerId || generateUUID(),
          mode: isVsAI ? 'ai' : 'pvp',
          result,
          endReason: 'timeout',
          playerColor: playerColorRef.current,
          opponentName: isVsAI ? `IA ${aiDifficultyName}` : 'Jugador Local',
          opponentId: undefined,
          aiDifficulty: isVsAI ? aiDifficulty : undefined,
          duration: gameDuration,
          totalMoves: finalMoveCount,
          startTime: gameStartTime.toISOString(),
          endTime: now,
          finalFen: gameStateRef.current.game.fen(),
          pgn: gameStateRef.current.game.pgn(),
          synced: false,
          createdAt: now,
        });
        console.log('✅ Partida por timeout registrada');
      } catch (error) {
        console.error('❌ Error registrando partida por timeout:', error);
      }
    }
  }, [isVsAI, aiDifficulty, aiDifficultyName, gameStartTime, totalMoves, recordMatch, playerStats]);

  // Dos instancias separadas del hook de temporizador: una para PVP y otra para vs IA
  // El callback onTimeout solo muestra el modal; el hook ya detiene su propio intervalo internamente.
  const pvpTimer = useChessTimer(initialTime, handleTimeout);
  const aiTimer = useChessTimer(initialTime, handleTimeout);

  // Seleccionar el timer activo según el modo
  const activeTimer = useMemo(() => (isVsAI ? aiTimer : pvpTimer), [isVsAI, aiTimer, pvpTimer]);

  // Crear refs para las funciones del timer (estabilidad)
  const activeTimerFunctionsRef = useRef({
    stopTimer: activeTimer.stopTimer,
    startTimer: activeTimer.startTimer,
    resetTimer: activeTimer.resetTimer,
    addTime: activeTimer.addTime,
  });

  const pvpTimerFunctionsRef = useRef({
    stopTimer: pvpTimer.stopTimer,
  });

  const aiTimerFunctionsRef = useRef({
    stopTimer: aiTimer.stopTimer,
  });

  // Actualizar refs cuando cambian las funciones
  useEffect(() => {
    activeTimerFunctionsRef.current = {
      stopTimer: activeTimer.stopTimer,
      startTimer: activeTimer.startTimer,
      resetTimer: activeTimer.resetTimer,
      addTime: activeTimer.addTime,
    };
    pvpTimerFunctionsRef.current = {
      stopTimer: pvpTimer.stopTimer,
    };
    aiTimerFunctionsRef.current = {
      stopTimer: aiTimer.stopTimer,
    };
  }, [activeTimer.stopTimer, activeTimer.startTimer, activeTimer.resetTimer, activeTimer.addTime, pvpTimer.stopTimer, aiTimer.stopTimer]);

  // Funciones auxiliares para controlar el hook del temporizador - ahora estables
  const stopTimerLocal = useCallback(() => {
    console.log('[game] stopTimerLocal called');
    try { activeTimerFunctionsRef.current.stopTimer(); } catch (e) { /* ignore */ }
  }, []);

  // Helper para detener ambos timers (seguro) y evitar estados colgantes
  const stopAllTimers = useCallback(() => {
    try { pvpTimerFunctionsRef.current.stopTimer(); } catch (e) { /* ignore */ }
    try { aiTimerFunctionsRef.current.stopTimer(); } catch (e) { /* ignore */ }
    console.log('[game] stopAllTimers called');
  }, []);

  const startTimerLocal = useCallback((player: 'white' | 'black') => {
    console.log(`[game] startTimerLocal called for ${player}`);
    try { activeTimerFunctionsRef.current.startTimer(player); } catch (e) { /* ignore */ }
  }, []);

  // Aplicar incremento de tiempo usando el hook
  const applyIncrement = useCallback((player: 'white' | 'black') => {
    if (increment > 0) {
      try { activeTimerFunctionsRef.current.addTime(player, increment); } catch (e) { /* ignore */ }
    }
  }, [increment]);

  // Helper para crear timeouts seguros que se limpian automáticamente
  const createSafeTimeout = useCallback((callback: () => void, delay: number) => {
    const timeoutId = setTimeout(() => {
      callback();
      // Remover de la lista de pendientes
      const index = pendingTimeoutsRef.current.indexOf(timeoutId);
      if (index > -1) {
        pendingTimeoutsRef.current.splice(index, 1);
      }
    }, delay);
    pendingTimeoutsRef.current.push(timeoutId);
    return timeoutId;
  }, []);

  // refs y auxiliares
  const gameStateRef = useRef<any | null>(null);
  const prevTurnRef = useRef<string | null>(null);

  // Gestión del estado del juego
  const {
    gameState,
    setGameState,
    createNewGame,
    deleteGame,
    resetGame,
    showGameOverAlert,
  } = useGameState(gameType, isVsAI ? aiDifficulty : undefined);
  // Determinar skipPrompt de forma estable (primitiva) para usar en dependencias
  const skipPrompt = params?.skipPrompt === 'true';
  // Mostrar prompt al enfocar la pantalla (cada vez que se entra) para partidas locales
  useFocusEffect(
    useCallback(() => {
      // Si es multiplayer en línea, no preguntar
      if (isMultiplayer) return;

      // No mostrar prompt si la navegación solicitó skip
      if (skipPrompt) return;

      // Si se pasó newGame=true por params, forzamos crear una nueva partida (mantener comportamiento)
      try {
        if (params?.newGame === 'true') {
          try { stopAllTimers(); } catch (e) { /* ignore */ }
          if (isVsAI) {
            deleteGame('ai', aiDifficulty);
            createNewGame('ai', aiDifficulty);
            try { aiTimer.stopTimer(); } catch (e) { /* ignore */ }
            aiTimer.setTimes(initialTime, initialTime);
            if (isScreenFocusedRef.current) aiTimer.startTimer('white');
          } else {
            deleteGame('pvp');
            createNewGame('pvp');
            try { pvpTimer.stopTimer(); } catch (e) { /* ignore */ }
            pvpTimer.setTimes(initialTime, initialTime);
            if (isScreenFocusedRef.current) pvpTimer.startTimer('white');
          }

          try {
            if (isVsAI) {
              router.replace({ pathname: '/(tabs)/game', params: { vsAI: 'true', difficulty: aiDifficulty.toString(), difficultyName: aiDifficultyName, skipPrompt: 'true' } });
            } else {
              router.replace({ pathname: '/(tabs)/game', params: { skipPrompt: 'true' } });
            }
          } catch (e) { /* ignore */ }

          return;
        }
      } catch (e) {
        console.warn('Error al procesar newGame param:', e);
      }

      // Import dinámico del helper para evitar ciclos
      try {
        const { hasSavedGame } = require('../../hooks/useGameState');

        // Pausar temporizador mientras se muestra el prompt
        stopTimerLocal();

        if (isVsAI) {
          if (hasSavedGame('ai', aiDifficulty)) {
            Alert.alert(
              'Partida AI guardada',
              `Se encontró una partida guardada en dificultad ${aiDifficulty}. ¿Quieres continuarla?`,
              [
                { text: 'Nueva', style: 'destructive', onPress: () => { resetGame(); } },
                { text: 'Continuar', style: 'default', onPress: () => {
                  const current = gameStateRef.current;
                  if (current && !current.game.isGameOver()) {
                    const player = current.game.turn() === 'w' ? 'white' : 'black';
                    startTimerLocal(player);
                  }
                } }
              ],
              { cancelable: true }
            );
          }
        } else {
          if (hasSavedGame('pvp')) {
            Alert.alert(
              'Partida Local guardada',
              'Se encontró una partida local guardada. ¿Quieres continuarla?',
              [
                { text: 'Nueva', style: 'destructive', onPress: () => { resetGame(); } },
                { text: 'Continuar', style: 'default', onPress: () => {
                  const current = gameStateRef.current;
                  if (current && !current.game.isGameOver()) {
                    const player = current.game.turn() === 'w' ? 'white' : 'black';
                    startTimerLocal(player);
                  }
                } }
              ],
              { cancelable: true }
            );
          }
        }
      } catch (e) {
        console.warn('No se pudo comprobar partida guardada al entrar:', e);
      }
    }, [params?.newGame, params?.skipPrompt, isVsAI, aiDifficulty, isMultiplayer])
  );

  // Formatear tiempo en MM:SS
  const formatTime = useCallback((time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  }, []);

  // Efecto para manejar cambios en el estado de la aplicación
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        console.log('App volvió al primer plano');
        if (isScreenFocusedRef.current) {
          const current = gameStateRef.current;
          if (current && !current.game.isGameOver()) {
            startTimerLocal(current.game.turn() === 'w' ? 'white' : 'black');
          }
        }
      } else if (nextAppState.match(/inactive|background/)) {
        console.log('App va a segundo plano - deteniendo temporizador');
        stopTimerLocal();
      }
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, [startTimerLocal, stopTimerLocal]);

  // Limpieza al desmontar: detener AMBOS timers para evitar memory leaks
  useEffect(() => {
    return () => {
      console.log('[game] Component unmounting - stopping all timers');
      stopAllTimers();
      // Limpiar todos los timeouts pendientes
      pendingTimeoutsRef.current.forEach(timeoutId => clearTimeout(timeoutId));
      pendingTimeoutsRef.current = [];
    };
  }, [stopAllTimers]);

  // Mantener refs en sincronia con estados actualizados
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

  // Efecto único para manejar inicio del temporizador cuando inicia una nueva partida
  useEffect(() => {
    if (!gameState || gameState.isGameOver) {
      console.log('[game] Game over or no game - stopping timer');
      stopTimerLocal();
      return;
    }

    // Iniciar el timer para el jugador actual cuando se crea una nueva partida
    // o cuando el juego cambia (nuevo ID)
    const player = gameState.game.turn() === 'w' ? 'white' : 'black';
    console.log(`[game] New game detected (${gameState.id}) - starting timer for ${player}`);
    
    // Pequeño delay para asegurar que todo esté listo
    const timerId = setTimeout(() => {
      if (isScreenFocusedRef.current) {
        startTimerLocal(player);
      }
    }, 100);

    return () => clearTimeout(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState?.id]);

  // Detener temporizador cuando el juego termina
  useEffect(() => {
    if (gameState?.isGameOver) {
      console.log('[game] Game over - stopping timer');
      stopTimerLocal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState?.isGameOver]);

  // Usar useFocusEffect para detectar cuando la pantalla pierde el foco
  useFocusEffect(
    useCallback(() => {
      isScreenFocusedRef.current = true;
      console.log('Pantalla enfocada - temporizador activo');

      // Cancelar cualquier timeout pendiente de pérdida de foco
      if (pendingLoseFocusTimeoutRef.current) {
        clearTimeout(pendingLoseFocusTimeoutRef.current);
        pendingLoseFocusTimeoutRef.current = null;
      }

      // Reanudar temporizador si el juego está en progreso
      if (gameState && !gameState.game.isGameOver() && !activeTimer.isRunning) {
        const player = gameState.game.turn() === 'w' ? 'white' : 'black';
        startTimerLocal(player);
      }

      // Debounce: solo detener el timer si la pantalla permanece desenfocada pasados 500ms
      return () => {
        isScreenFocusedRef.current = false;
        console.log('Pantalla perdió foco - programando detención del temporizador');
        pendingLoseFocusTimeoutRef.current = setTimeout(() => {
          console.log('Pantalla desenfocada - deteniendo temporizador tras debounce');
          stopTimerLocal();
          pendingLoseFocusTimeoutRef.current = null;
        }, 500);
      };
    }, [gameState, startTimerLocal, stopTimerLocal])
  );

  // Listeners de Socket.io para multiplayer
  useEffect(() => {
    if (!isMultiplayer || !multiplayerGameId) return;

    console.log('[Multiplayer] Setting up socket listeners for game:', multiplayerGameId);

    // Recibir movimiento del oponente
    const handleGameMove = (data: any) => {
      console.log('[Multiplayer] Move event received:', JSON.stringify(data, null, 2));
      
      if (data.gameId !== multiplayerGameId) {
        console.log('[Multiplayer] Ignoring move for different game');
        return;
      }
      
      console.log('[Multiplayer] Processing opponent move:', data.move);
      
      // Vibración al recibir movimiento
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      // Aplicar el movimiento al tablero
      if (gameStateRef.current) {
        const chess = new Chess(gameStateRef.current.game.fen());
        try {
          const result = chess.move(data.move);
          
          if (!result) {
            console.error('[Multiplayer] Invalid move received:', data.move);
            return;
          }
          
          console.log('[Multiplayer] Move applied successfully:', result);
          console.log('[Multiplayer] New FEN:', chess.fen());
          
          // Actualizar estado
          setGameState(prevState => prevState ? {
            ...prevState,
            game: chess,
            history: chess.history({ verbose: true }),
            isGameOver: chess.isGameOver(),
          } : null);
          setTotalMoves(chess.history().length);
          
          // Cambiar turno del temporizador
          const nextPlayer = chess.turn() === 'w' ? 'white' : 'black';
          activeTimerFunctionsRef.current.stopTimer();
          activeTimerFunctionsRef.current.startTimer(nextPlayer);
          
          // Verificar game over
          if (chess.isGameOver()) {
            handleGameEnd(chess);
          }
        } catch (error) {
          console.error('[Multiplayer] Error applying opponent move:', error);
        }
      }
    };

    // Fin de juego
    const handleGameEnd = async (data: any) => {
      if (data.gameId !== multiplayerGameId) return;
      
      console.log('[Multiplayer] Game ended:', data);
      activeTimerFunctionsRef.current.stopTimer();
      
      // Determinar resultado
      const isDraw = data.winner === null || data.winner === 'draw';
      const isVictory = !isDraw && data.winner === playerColor;
      
      // Vibración fuerte al terminar juego
      Haptics.notificationAsync(
        isVictory ? 
          Haptics.NotificationFeedbackType.Success : 
          (isDraw ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Error)
      );
      
      // Construir mensaje detallado
      let resultText = isDraw ? 'Tablas' : (isVictory ? 'Victoria' : 'Derrota');
      let reasonText = '';
      
      switch (data.reason) {
        case 'resignation':
          if (data.resignedPlayer) {
            reasonText = `${data.resignedPlayer} se rindió`;
          } else {
            reasonText = 'Rendición';
          }
          break;
        case 'checkmate':
          reasonText = 'Jaque mate';
          break;
        case 'stalemate':
          reasonText = 'Ahogado';
          break;
        case 'insufficient-material':
          reasonText = 'Material insuficiente';
          break;
        case 'threefold-repetition':
          reasonText = 'Triple repetición';
          break;
        case 'fifty-move-rule':
          reasonText = 'Regla de 50 movimientos';
          break;
        case 'draw-agreement':
          reasonText = 'Tablas por acuerdo mutuo';
          break;
        case 'timeout':
          reasonText = 'Tiempo agotado';
          break;
        case 'disconnect':
          reasonText = 'Desconexión del oponente';
          break;
        default:
          reasonText = data.reason;
      }
      
      // 📊 Registrar la partida multijugador
      if (gameStateRef.current && playerStats) {
        const gameDuration = Math.floor((Date.now() - gameStartTime.getTime()) / 1000);
        const now = new Date().toISOString();
        const finalMoveCount = gameStateRef.current.game.history().length;
        
        // Determinar resultado basado en los datos del servidor
        let result: 'win' | 'loss' | 'draw' = 'draw';
        if (!isDraw) {
          result = isVictory ? 'win' : 'loss';
        }
        
        // Mapear razón del servidor a formato local
        let endReason: 'checkmate' | 'timeout' | 'resignation' | 'stalemate' | 'draw-agreement' | 'insufficient-material' = 'stalemate';
        switch (data.reason) {
          case 'resignation':
            endReason = 'resignation';
            break;
          case 'checkmate':
            endReason = 'checkmate';
            break;
          case 'stalemate':
            endReason = 'stalemate';
            break;
          case 'insufficient-material':
            endReason = 'insufficient-material';
            break;
          case 'threefold-repetition':
          case 'fifty-move-rule':
          case 'draw-agreement':
            endReason = 'draw-agreement';
            break;
          case 'timeout':
            endReason = 'timeout';
            break;
          case 'disconnect':
            endReason = 'timeout'; // Tratamos desconexión como timeout
            break;
        }
        
        try {
          await recordMatch({
            matchId: multiplayerGameId || generateUUID(),
            playerId: playerStats.playerId,
            mode: 'pvp', // 🔧 Cambiar a 'pvp' para que el backend lo procese correctamente
            result,
            endReason,
            playerColor: playerColorRef.current,
            opponentName: opponentUsername || 'Oponente',
            opponentId: params.opponentId as string,
            opponentRating: opponentRating, // 📊 Incluir rating del oponente para cálculo ELO
            duration: gameDuration,
            totalMoves: finalMoveCount,
            startTime: gameStartTime.toISOString(),
            endTime: now,
            finalFen: gameStateRef.current.game.fen(),
            pgn: gameStateRef.current.game.pgn(),
            synced: false,
            createdAt: now,
          });
          console.log('✅ Partida multijugador registrada:', {
            result,
            endReason,
            moves: finalMoveCount
          });
        } catch (error) {
          console.error('❌ Error registrando partida multijugador:', error);
        }
      }
      
      Alert.alert(
        'Partida Terminada',
        `Resultado: ${resultText}\nRazón: ${reasonText}`,
        [{ text: 'Volver al menú', onPress: () => router.replace('/(tabs)/menu') }]
      );
    };

    // Oponente desconectado
    const handleOpponentDisconnected = (data: any) => {
      if (data.gameId !== multiplayerGameId) return;
      
      console.log('[Multiplayer] Opponent disconnected');
      activeTimerFunctionsRef.current.stopTimer();
      
      // Vibración de advertencia
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      
      Alert.alert(
        'Oponente Desconectado',
        `Tu oponente se ha desconectado. Si no vuelve en ${data.countdown} segundos, ganarás automáticamente.`,
        [{ text: 'OK' }]
      );
    };

    // Oponente reconectado
    const handleOpponentReconnected = (data: any) => {
      if (data.gameId !== multiplayerGameId) return;
      
      console.log('[Multiplayer] Opponent reconnected');
      
      // Vibración suave de reconexión
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // Reanudar temporizador
      if (gameStateRef.current && !gameStateRef.current.game.isGameOver()) {
        const player = gameStateRef.current.game.turn() === 'w' ? 'white' : 'black';
        activeTimerFunctionsRef.current.startTimer(player);
      }
      
      Alert.alert('Oponente Reconectado', 'Tu oponente ha vuelto al juego.', [{ text: 'OK' }]);
    };

    // Oferta de tablas
    const handleDrawOffer = (data: any) => {
      if (data.gameId !== multiplayerGameId) return;
      
      console.log('[Multiplayer] Draw offer received');
      
      // Vibración al recibir oferta
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      Alert.alert(
        'Oferta de Tablas',
        'Tu oponente ofrece tablas. ¿Aceptas?',
        [
          { text: 'Rechazar', style: 'cancel', onPress: () => multiplayerService.respondToDraw(multiplayerGameId, false) },
          { text: 'Aceptar', onPress: () => multiplayerService.respondToDraw(multiplayerGameId, true) }
        ]
      );
    };

    // Respuesta a oferta de tablas
    const handleDrawResponse = (data: any) => {
      if (data.gameId !== multiplayerGameId) return;
      
      console.log('[Multiplayer] Draw response:', data.accepted);
      
      if (data.accepted) {
        Alert.alert('Tablas Aceptadas', 'Ambos jugadores acordaron tablas.');
      } else {
        Alert.alert('Tablas Rechazadas', 'Tu oponente rechazó las tablas.');
      }
    };

    // Registrar listeners
    multiplayerService.on('game_move', handleGameMove);
    multiplayerService.on('game_end', handleGameEnd);
    multiplayerService.on('opponent_disconnected', handleOpponentDisconnected);
    multiplayerService.on('opponent_reconnected', handleOpponentReconnected);
    multiplayerService.on('draw_offer', handleDrawOffer);
    multiplayerService.on('draw_response', handleDrawResponse);

    // Cleanup
    return () => {
      multiplayerService.off('game_move', handleGameMove);
      multiplayerService.off('game_end', handleGameEnd);
      multiplayerService.off('opponent_disconnected', handleOpponentDisconnected);
      multiplayerService.off('opponent_reconnected', handleOpponentReconnected);
      multiplayerService.off('draw_offer', handleDrawOffer);
      multiplayerService.off('draw_response', handleDrawResponse);
    };
  }, [isMultiplayer, multiplayerGameId, playerColor, router, setGameState, setTotalMoves]);

  const handleGameEnd = useCallback(async (game: Chess) => {
    // Determinar resultado y razón
    let result: 'win' | 'loss' | 'draw' = 'draw';
    let endReason: 'checkmate' | 'timeout' | 'resignation' | 'stalemate' | 'draw-agreement' | 'insufficient-material' = 'stalemate';
    
    if (game.isCheckmate()) {
      const winner = game.turn() === 'w' ? 'black' : 'white';
      result = winner === playerColorRef.current ? 'win' : 'loss';
      endReason = 'checkmate';
    } else if (game.isStalemate()) {
      result = 'draw';
      endReason = 'stalemate';
    } else if (game.isInsufficientMaterial()) {
      result = 'draw';
      endReason = 'insufficient-material';
    } else if (game.isThreefoldRepetition() || game.isDraw()) {
      result = 'draw';
      endReason = 'draw-agreement';
    }

    // Calcular duración y movimientos finales
    const gameDuration = Math.floor((Date.now() - gameStartTime.getTime()) / 1000);
    const now = new Date().toISOString();
    // Obtener el número total de movimientos del juego (más confiable que el estado)
    const finalMoveCount = game.history().length;
    console.log(`[game] Registrando partida - Movimientos totales: ${finalMoveCount}`);

    // Registrar partida
    try {
      await recordMatch({
        matchId: multiplayerGameId || generateUUID(),
        playerId: playerStats?.playerId || generateUUID(),
        mode: isVsAI ? 'ai' : 'pvp', // 🔧 Simplificar: AI o PVP (tanto local como online)
        result,
        endReason,
        playerColor: playerColorRef.current,
        opponentName: isMultiplayer ? opponentUsername || 'Oponente' : (isVsAI ? `IA ${aiDifficultyName}` : 'Jugador Local'),
        opponentId: isMultiplayer ? params.opponentId as string : undefined,
        opponentRating: isMultiplayer && opponentRating ? opponentRating : undefined, // 📊 Rating del oponente
        aiDifficulty: isVsAI ? aiDifficulty : undefined,
        isLocalPvp: !isMultiplayer && !isVsAI, // 🏠 Marcar si es PvP local
        duration: gameDuration,
        totalMoves: finalMoveCount,
        startTime: gameStartTime.toISOString(),
        endTime: now,
        finalFen: game.fen(),
        pgn: game.pgn(),
        synced: false,
        createdAt: now,
      });
      console.log('✅ Partida registrada y sincronizada');
    } catch (error) {
      console.error('❌ Error registrando partida:', error);
    }

    // Mostrar alert de fin de juego
    showGameOverAlert(game);
  }, [isVsAI, aiDifficulty, aiDifficultyName, gameStartTime, totalMoves, recordMatch, showGameOverAlert, playerStats]);

  const handleAITurn = useCallback((currentTurn: 'white' | 'black') => {
    if (isVsAI && currentTurn === 'black') {
      setIsAITurn(true);
      console.log('IA comenzando turno - temporizador negro debe correr');
    } else {
      setIsAITurn(false);
    }
  }, [isVsAI]);

  const handleGameUpdate = useCallback((newGame: Chess) => {
    console.log('[game] handleGameUpdate called');
    const oldTurn = gameState?.game.turn() === 'w' ? 'white' : 'black';
    const newTurn = newGame.turn() === 'w' ? 'white' : 'black';

    // Obtener el último movimiento para enviarlo al servidor
    const history = newGame.history({ verbose: true });
    const lastMove = history.length > 0 ? history[history.length - 1] : null;

    // Enviar movimiento al servidor si es multiplayer
    if (isMultiplayer && multiplayerGameId && lastMove) {
      multiplayerService.sendMove(
        multiplayerGameId,
        {
          from: lastMove.from,
          to: lastMove.to,
          promotion: lastMove.promotion
        },
        newGame.fen()
      );
    }

    // Aplicar incremento al jugador que acaba de mover
    if (oldTurn !== newTurn && increment > 0) {
      applyIncrement(oldTurn);
    }

    // Actualizar contador de movimientos - contar todos los movimientos del historial
    const moveCount = newGame.history().length;
    console.log(`[game] Total moves: ${moveCount}`);
    setTotalMoves(moveCount);

    // Actualizar el estado del juego
    setGameState(prevState => prevState ? { 
      ...prevState, 
      game: newGame, 
      history: newGame.history({ verbose: true }), 
      isGameOver: newGame.isGameOver() 
    } : null);

    // Manejar fin del juego
    if (newGame.isGameOver()) {
      console.log('[game] Game over detected');
      stopTimerLocal();
      handleGameEnd(newGame);
      return;
    }

    // Iniciar el temporizador para el nuevo turno
    console.log(`[game] Starting timer for ${newTurn}`);
    startTimerLocal(newTurn);

    // NOTA: No llamamos a makeAiMove aquí porque Board.tsx ya lo maneja
    // a través de su useEffect que detecta cuando turn === 'b'
    
    console.log(`Juego actualizado - Turno: ${newGame.turn()}`);
    console.log(`Tiempo restante - Blancas: ${activeTimer.whiteTime}s, Negras: ${activeTimer.blackTime}s`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState, setGameState, showGameOverAlert, applyIncrement, startTimerLocal, stopTimerLocal, increment, isMultiplayer, multiplayerGameId]);

  const handleResetGame = useCallback(() => {
    Alert.alert(
      "Reiniciar Partida",
      "¿Estás seguro de que quieres reiniciar la partida actual?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Reiniciar",
          style: "destructive",
          onPress: () => {
            stopTimerLocal();
            resetGame();
            setIsAITurn(false);
            // Reiniciar los tiempos en el hook
            activeTimerFunctionsRef.current.resetTimer(initialTime);

            // Reiniciar temporizador después del reset si corresponde
            createSafeTimeout(() => {
              startTimerLocal('white');
            }, 100);
          }
        }
      ]
    );
  }, [resetGame, activeTimer, initialTime, startTimerLocal, stopTimerLocal, createSafeTimeout]);

  const handleNewGame = useCallback(() => {
    Alert.alert(
      "Nueva Partida",
      "¿Estás seguro de que quieres comenzar una nueva partida? Se perderá el progreso actual.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Nueva Partida",
          style: "destructive",
          onPress: () => {
            stopTimerLocal();
            // Reiniciar/crear nueva partida
            createNewGame(gameType, isVsAI ? aiDifficulty : undefined);
            setIsAITurn(false);
            activeTimerFunctionsRef.current.resetTimer(initialTime);

            createSafeTimeout(() => {
              startTimerLocal('white');
            }, 100);
          }
        }
      ]
    );
  }, [createNewGame, gameType, isVsAI, aiDifficulty, activeTimer, initialTime, startTimerLocal, stopTimerLocal, createSafeTimeout]);

  const handleSurrender = useCallback(async () => {
    const surrenderAction = async () => {
      stopTimerLocal();
      
      // 📊 Registrar la partida antes de borrarla
      if (gameStateRef.current && playerStats) {
        const currentGame = gameStateRef.current;
        const result: 'win' | 'loss' | 'draw' = 'loss'; // El jugador pierde al rendirse
        const endReason: 'resignation' = 'resignation';
        
        const duration = Math.floor((Date.now() - gameStartTime.getTime()) / 1000);
        const playerColor = playerColorRef.current;
        // Obtener movimientos del historial del juego
        const finalMoveCount = currentGame.game.history().length;
        console.log(`[game] Rendición - Movimientos totales: ${finalMoveCount}`);
        
        const matchRecord: MatchRecord = {
          matchId: generateUUID(),
          playerId: playerStats.playerId,
          mode: isVsAI ? 'ai' : 'pvp',
          result,
          endReason,
          playerColor,
          opponentName: isVsAI ? `IA ${aiDifficultyName}` : 'Jugador Local',
          opponentId: isVsAI ? undefined : 'unknown',
          aiDifficulty: isVsAI ? aiDifficulty : undefined,
          totalMoves: finalMoveCount,
          duration,
          startTime: gameStartTime.toISOString(),
          endTime: new Date().toISOString(),
          synced: false,
          createdAt: new Date().toISOString()
        };
        
        console.log('📊 Registrando rendición:', matchRecord);
        await recordMatch(matchRecord);
      }
      
      const winner = isVsAI ? "La IA gana" : "Tu oponente gana";
      Alert.alert("Partida Terminada", `Te has rendido. ${winner}`);
      deleteGame(gameType, isVsAI ? aiDifficulty : undefined);
      createSafeTimeout(() => router.replace('/(tabs)/menu'), 2000);
    };

    if (config.gameSettings.confirmResign) {
      Alert.alert(
        "Rendirse",
        "¿Estás seguro de que quieres rendirte?",
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Rendirse",
            style: "destructive",
            onPress: surrenderAction
          }
        ]
      );
    } else {
      await surrenderAction();
    }
  }, [deleteGame, gameType, isVsAI, aiDifficulty, router, stopTimerLocal, config.gameSettings.confirmResign, createSafeTimeout, gameStartTime, totalMoves, playerColorRef, playerStats, recordMatch, generateUUID]);

  const handleTimeOut = useCallback((player: 'white' | 'black') => {
    stopTimerLocal();
    setTimeOutPlayer(player);
    setShowTimeOutModal(true);
  }, [stopTimerLocal]);

  const closeTimeOutModal = useCallback(() => {
    setShowTimeOutModal(false);
  }, []);

  const handleBackToHub = useCallback(() => {
    Alert.alert(
      "Volver al HUB",
      "¿Quieres salir de la partida y volver al HUB de juegos?",
      [
        {
          text: "Continuar Jugando",
          style: "cancel"
        },
        {
          text: "Volver al HUB",
          style: "destructive",
          onPress: () => {
            stopTimerLocal();
            router.replace('/(tabs)/menu');
          }
        }
      ]
    );
  }, [router, stopTimerLocal]);

  // Manejar botón físico "Atrás" sólo cuando la pantalla de juego esté enfocada
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        // Mostrar el mismo prompt que el control UI
        handleBackToHub();
        return true; // indicamos que manejamos el evento
      };

      const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => backHandler.remove();
    }, [handleBackToHub])
  );

  const getGameTitle = useCallback(() => {
    return isVsAI ? `vs IA (${aiDifficultyName})` : 'Partida Local';
  }, [isVsAI, aiDifficultyName]);

  const getPlayerInfo = useCallback(() => {
    return isVsAI ? 'IA 🤖' : 'Jugador 2';
  }, [isVsAI]);

  const getGameTypeInfo = useCallback(() => {
    const gameStatus = gameState && !gameState.game.isGameOver() ? '• Partida en curso' : '• Nueva partida';
    const timeMinutes = Math.floor(initialTime / 60);
    const incrementText = increment > 0 ? `+${increment}s` : 'sin incremento';
    return isVsAI 
      ? `Modo: vs IA • Dificultad: ${aiDifficultyName} • ${timeMinutes} min ${incrementText} ${gameStatus}`
      : `Modo: Jugador vs Jugador • ${timeMinutes} min ${incrementText} ${gameStatus}`;
  }, [isVsAI, aiDifficultyName, gameState, initialTime, increment]);

  // Memoizar cálculos responsivos
  const responsiveMetrics = useMemo(() => {
    const getSize = (baseSize: number) => {
      const scale = Math.min(SCREEN_WIDTH / 375, 1.8);
      return Math.max(baseSize * scale, baseSize);
    };

    const getFontSize = (baseSize: number) => {
      const scale = Math.min(SCREEN_WIDTH / 375, 1.5);
      return Math.max(baseSize * scale, baseSize * 0.8);
    };

    return {
      getSize,
      getFontSize,
      padding: {
        small: getSize(8),
        medium: getSize(12),
        large: getSize(16),
        xlarge: getSize(20)
      }
    };
  }, [SCREEN_WIDTH, SCREEN_HEIGHT]);

  const { getSize, getFontSize, padding } = responsiveMetrics;

  // Memoizar estilos
  const styles = useMemo(() => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: Colors.primary,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: Colors.primary,
    },
    loadingText: {
      color: Colors.text.primary,
      fontSize: getFontSize(18),
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: padding.medium,
      paddingTop: SCREEN_HEIGHT * 0.06,
      backgroundColor: 'rgba(13, 27, 42, 0.9)',
      borderBottomWidth: 2,
      borderBottomColor: Colors.accent,
    },
    backButton: {
      padding: padding.small,
    },
    backButtonText: {
      color: Colors.accent,
      fontSize: getFontSize(14),
      fontWeight: '600',
    },
    titleContainer: {
      alignItems: 'center',
      flex: 1,
    },
    title: {
      fontSize: getFontSize(18),
      fontWeight: 'bold',
      color: Colors.text.primary,
      textAlign: 'center',
    },
    gameType: {
      fontSize: getFontSize(11),
      color: Colors.text.secondary,
      marginTop: 2,
      textAlign: 'center',
    },
    placeholder: {
      width: getSize(50),
    },
    playerInfoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      paddingHorizontal: padding.medium,
      paddingVertical: padding.small,
      backgroundColor: 'rgba(13, 27, 42, 0.7)',
    },
    playerSection: {
      alignItems: 'center',
      flex: 1,
    },
    playerHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 8,
    },
    playerDetails: {
      alignItems: 'flex-start',
    },
    playerName: {
      fontSize: getFontSize(12),
      fontWeight: '600',
      color: Colors.primary,
      textAlign: 'center',
      marginBottom: 2,
    },
    playerSubname: {
      fontSize: getFontSize(10),
      color: Colors.text.secondary,
      textAlign: 'center',
    },
    aiPlayerIcon: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: '#2a2a2a',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: '#4A90E2',
    },
    aiIconText: {
      fontSize: 18,
    },
    timerContainer: {
      alignItems: 'center',
      marginTop: 6,
    },
    timerLabel: {
      fontSize: getFontSize(10),
      color: Colors.text.secondary,
      marginBottom: 2,
    },
    timerText: {
      fontSize: getFontSize(16),
      fontWeight: 'bold',
      color: Colors.text.primary,
    },
    turnIndicatorContainer: {
      alignItems: 'center',
      flex: 1,
      justifyContent: 'center',
      marginTop: 4,
    },
    turnText: {
      fontSize: getFontSize(16),
      fontWeight: 'bold',
      color: Colors.accent,
      textAlign: 'center',
    },
    turnSubtext: {
      fontSize: getFontSize(10),
      color: Colors.text.secondary,
      fontStyle: 'italic',
      textAlign: 'center',
      marginTop: 2,
    },
    boardContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: padding.small,
      paddingBottom: getSize(110),
    },
    controls: {
      position: 'absolute',
      left: padding.medium,
      right: padding.medium,
      bottom: SCREEN_HEIGHT * 0.04,
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: padding.small,
      paddingHorizontal: padding.medium,
      backgroundColor: 'rgba(13, 27, 42, 0.9)',
      borderRadius: 12,
      zIndex: 50,
    },
    controlButton: {
      backgroundColor: Colors.accent,
      paddingHorizontal: padding.large,
      paddingVertical: padding.medium,
      borderRadius: 8,
      minWidth: getSize(80),
      alignItems: 'center',
    },
    resignButton: {
      backgroundColor: '#dc2626',
    },
    drawButton: {
      backgroundColor: '#16a34a',
    },
    onlinePlayerIcon: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: '#1e40af',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: '#3b82f6',
    },
    onlineIconText: {
      fontSize: 18,
    },
    playerRating: {
      fontSize: getFontSize(9),
      color: Colors.accent,
      marginTop: 2,
    },
    multiplayerColorIndicator: {
      backgroundColor: 'rgba(74, 144, 226, 0.2)',
      padding: padding.small,
      marginHorizontal: padding.medium,
      marginVertical: padding.small,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: Colors.accent,
      alignItems: 'center',
    },
    multiplayerColorText: {
      color: Colors.accent,
      fontSize: getFontSize(12),
      fontWeight: '600',
    },
    controlButtonText: {
      color: Colors.primary,
      fontWeight: 'bold',
      fontSize: getFontSize(12),
    },
    instructions: {
      padding: padding.medium,
      backgroundColor: 'rgba(255, 215, 0, 0.1)',
      margin: padding.small,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: Colors.accent,
    },
    instructionsText: {
      color: Colors.text.secondary,
      fontSize: getFontSize(10),
      textAlign: 'center',
      fontStyle: 'italic',
    },
    aiThinkingIndicator: {
      position: 'absolute',
      top: SCREEN_HEIGHT * 0.15,
      alignSelf: 'center',
      backgroundColor: 'rgba(255, 215, 0, 0.9)',
      paddingHorizontal: padding.large,
      paddingVertical: padding.small,
      borderRadius: 20,
      zIndex: 1000,
    },
    aiThinkingText: {
      color: Colors.primary,
      fontSize: getFontSize(14),
      fontWeight: 'bold',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: Colors.primary,
      padding: padding.large,
      borderRadius: 15,
      alignItems: 'center',
      margin: padding.large,
      borderWidth: 2,
      borderColor: Colors.accent,
    },
    modalTitle: {
      fontSize: getFontSize(20),
      fontWeight: 'bold',
      color: Colors.accent,
      marginBottom: 10,
      textAlign: 'center',
    },
    modalMessage: {
      fontSize: getFontSize(14),
      color: Colors.text.primary,
      marginBottom: 5,
      textAlign: 'center',
    },
    modalResult: {
      fontSize: getFontSize(16),
      fontWeight: 'bold',
      color: '#ff6b6b',
      marginBottom: 20,
      textAlign: 'center',
    },
    modalButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: '100%',
    },
    modalButton: {
      flex: 1,
      padding: padding.medium,
      borderRadius: 8,
      marginHorizontal: 5,
      alignItems: 'center',
    },
    primaryButton: {
      backgroundColor: Colors.accent,
    },
    secondaryButton: {
      backgroundColor: '#6c757d',
    },
    modalButtonText: {
      color: Colors.primary,
      fontWeight: 'bold',
      fontSize: getFontSize(12),
    },
  }), [SCREEN_WIDTH, SCREEN_HEIGHT, getSize, getFontSize, padding]);

  if (!gameState) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Creando partida...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackToHub} style={styles.backButton}>
          <Text style={styles.backButtonText}>← HUB</Text>
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{getGameTitle()}</Text>
          <Text style={styles.gameType}>{getGameTypeInfo()}</Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      {/* Información de jugadores con timers */}
      <View style={styles.playerInfoRow}>
        <View style={styles.playerSection}>
          <View style={styles.playerHeader}>
            <UserProfile user={user} size={30} showName={false} />
            <View style={styles.playerDetails}>
              <Text style={styles.playerName}>Blancas</Text>
              <Text style={styles.playerSubname}>{user?.username || 'Tú'}</Text>
            </View>
          </View>
          <View style={styles.timerContainer}>
            <Text style={styles.timerLabel}>Tiempo:</Text>
            <Text style={[
              styles.timerText,
              gameState.game.turn() === 'w' && { color: Colors.accent }
            ]}>
              {formatTime(activeTimer.whiteTime)}
            </Text>
          </View>
        </View>

        <View style={styles.turnIndicatorContainer}>
          <Text style={styles.turnText}>
            {isMultiplayer ? (
              (gameState?.game.turn() === 'w' ? 'white' : 'black') === playerColor ? 
                '¡Tu turno!' : 
                'Turno del oponente'
            ) : isAITurn ? 
              'Turno de la IA' 
              : gameState?.game.turn() === 'w' 
                ? 'Turno de Blancas' 
                : 'Turno de Negras'}
          </Text>
          <Text style={styles.turnSubtext}>
            {isMultiplayer ? (
              (gameState?.game.turn() === 'w' ? 'white' : 'black') === playerColor ? 
                '♟️ Mueve!' : 
                '⏳ Esperando...'
            ) : isAITurn ? '🤖 Pensando...' : '¡Juega!'}
          </Text>
        </View>

        <View style={styles.playerSection}>
          <View style={styles.playerHeader}>
            {isVsAI ? (
              <View style={styles.aiPlayerIcon}>
                <Text style={styles.aiIconText}>🤖</Text>
              </View>
            ) : isMultiplayer ? (
              <View style={styles.onlinePlayerIcon}>
                <Text style={styles.onlineIconText}>👤</Text>
              </View>
            ) : (
              <UserProfile user={user} size={30} showName={false} />
            )}
            <View style={styles.playerDetails}>
              <Text style={styles.playerName}>Negras</Text>
              <Text style={styles.playerSubname}>
                {isMultiplayer ? opponentUsername || 'Oponente' : getPlayerInfo()}
              </Text>
              {isMultiplayer && opponentRating && (
                <Text style={styles.playerRating}>Rating: {opponentRating}</Text>
              )}
            </View>
          </View>
          <View style={styles.timerContainer}>
            <Text style={styles.timerLabel}>Tiempo:</Text>
            <Text style={[
              styles.timerText,
              gameState.game.turn() === 'b' && { color: Colors.accent }
            ]}>
              {formatTime(activeTimer.blackTime)}
            </Text>
          </View>
        </View>
      </View>

      {/* Indicador de color en multiplayer */}
      {isMultiplayer && (
        <View style={styles.multiplayerColorIndicator}>
          <Text style={styles.multiplayerColorText}>
            Juegas con {playerColor === 'white' ? '♔ Blancas' : '♚ Negras'}
          </Text>
        </View>
      )}

      {/* Tablero de ajedrez */}
      <View style={styles.boardContainer}>
        <Board 
          key={`board_${gameState.id}_${isVsAI}_${aiDifficulty}`}
          game={gameState.game}
          onTimeOut={handleTimeOut}
          onTurnChange={handleAITurn}
          onGameUpdate={handleGameUpdate}
          isVsAI={isVsAI}
          isAITurn={isAITurn}
          aiDifficulty={aiDifficulty}
          boardTheme={config.appearance.boardTheme}
          showLegalMoves={config.appearance.showLegalMoves}
          highlightLastMove={config.appearance.highlightLastMove}
          animations={config.appearance.animations}
          enableUndo={config.gameSettings.enableUndo}
          autoPromoteToQueen={config.gameSettings.autoPromoteToQueen}
          isMultiplayer={isMultiplayer}
          playerColor={playerColor}
        />
      </View>

      {/* Controles del juego */}
      <View style={styles.controls}>
        {isMultiplayer ? (
          <>
            <TouchableOpacity 
              style={[styles.controlButton, styles.resignButton]} 
              onPress={() => {
                Alert.alert(
                  'Rendirse',
                  '¿Estás seguro de que quieres rendirte? Perderás la partida.',
                  [
                    { text: 'Cancelar', style: 'cancel' },
                    { 
                      text: 'Rendirse', 
                      style: 'destructive', 
                      onPress: () => multiplayerService.resign(multiplayerGameId!) 
                    }
                  ]
                );
              }}
            >
              <Text style={styles.controlButtonText}>🏳️ Rendirse</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.controlButton, styles.drawButton]} 
              onPress={() => {
                Alert.alert(
                  'Ofrecer Tablas',
                  '¿Quieres ofrecer tablas a tu oponente?',
                  [
                    { text: 'Cancelar', style: 'cancel' },
                    { 
                      text: 'Ofrecer', 
                      onPress: () => multiplayerService.offerDraw(multiplayerGameId!) 
                    }
                  ]
                );
              }}
            >
              <Text style={styles.controlButtonText}>🤝 Tablas</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.controlButton} onPress={handleSurrender}>
              <Text style={styles.controlButtonText}>Rendirse</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.controlButton} onPress={handleResetGame}>
              <Text style={styles.controlButtonText}>Reiniciar</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Instrucciones eliminadas por solicitud de UI (recuadro inferior) */}

      {/* Indicador de IA pensando */}
      {isAITurn && (
        <View style={styles.aiThinkingIndicator}>
          <Text style={styles.aiThinkingText}>🤖 IA pensando...</Text>
        </View>
      )}

      {/* Modal de tiempo agotado */}
      <Modal
        visible={showTimeOutModal}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>¡Tiempo Agotado!</Text>
            <Text style={styles.modalMessage}>
              {timeOutPlayer === 'white' ? 'Las blancas' : 'Las negras'} se han quedado sin tiempo
            </Text>
            <Text style={styles.modalResult}>
              Ganan {timeOutPlayer === 'white' ? 'las negras' : 'las blancas'}
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.primaryButton]}
                onPress={closeTimeOutModal}
              >
                <Text style={styles.modalButtonText}>Aceptar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.secondaryButton]}
                onPress={() => {
                  closeTimeOutModal();
                  resetGame();
                  setIsAITurn(false);
                  // Reiniciar tiempos en el hook
                  activeTimerFunctionsRef.current.resetTimer(initialTime);
                  // Arrancar si corresponde
                  createSafeTimeout(() => {
                    startTimerLocal('white');
                  }, 100);
                }}
              >
                <Text style={styles.modalButtonText}>Reiniciar Partida</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
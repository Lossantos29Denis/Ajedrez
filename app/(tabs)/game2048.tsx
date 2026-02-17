/**
 * Pantalla del juego 2048
 * Juego completo con controles de gestos y botones
 */

import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Alert,
    BackHandler,
    GestureResponderEvent,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Board2048 } from '../../components/game2048/Board2048';
import { useAuth } from '../../contexts/AuthContext';
import { useGame2048Stats } from '../../hooks/useGame2048Stats';
import { markGame2048MatchAsSynced } from '../../services/game2048Storage';
import { submitScore } from '../../services/leaderboard2048Api';
import { Game2048Match } from '../../types/game2048Stats';
import {
    Direction,
    GameState,
    initGame,
    move,
    undo
} from '../../utils/game2048Logic';
import { generateUUID } from '../../utils/uuid';

export default function Game2048Screen() {
  const router = useRouter();
  const { timer } = useLocalSearchParams<{ timer?: string }>();
  const { user } = useAuth();
  const { recordMatch } = useGame2048Stats();
  const [gameState, setGameState] = useState<GameState>(() => initGame());
  const parsedTimer = Array.isArray(timer) ? timer[0] : timer;
  const timerDuration = Number.isFinite(Number(parsedTimer))
    ? Math.max(0, Math.floor(Number(parsedTimer)))
    : 0;
  const [remainingTime, setRemainingTime] = useState<number>(timerDuration);
  const [endReason, setEndReason] = useState<'timeout' | 'lose' | null>(null);
  const startTimeRef = useRef<Date>(new Date());
  const movesCountRef = useRef<number>(0);
  const matchSavedRef = useRef<boolean>(false);

  // Reiniciar el juego cada vez que se entra a la pantalla
  useFocusEffect(
    useCallback(() => {
      setGameState(initGame());
      startTimeRef.current = new Date();
      movesCountRef.current = 0;
      matchSavedRef.current = false;
      setEndReason(null);
      setRemainingTime(timerDuration);
    }, [timerDuration])
  );

  useEffect(() => {
    if (!timerDuration) return;
    if (gameState.gameOver || gameState.won) return;
    if (remainingTime <= 0) return;

    const interval = setInterval(() => {
      setRemainingTime((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [timerDuration, gameState.gameOver, gameState.won, remainingTime]);

  useEffect(() => {
    if (!timerDuration) return;
    if (remainingTime !== 0) return;
    if (gameState.gameOver || gameState.won) return;

    setEndReason('timeout');
    setGameState((prev) => ({ ...prev, gameOver: true }));
  }, [remainingTime, timerDuration, gameState.gameOver, gameState.won]);

  useEffect(() => {
    if (gameState.gameOver && !gameState.won && !endReason) {
      setEndReason('lose');
    }
  }, [gameState.gameOver, gameState.won, endReason]);

  // Controles de gestos
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);

  const handleTouchStart = (event: GestureResponderEvent) => {
    const { pageX, pageY } = event.nativeEvent;
    setTouchStart({ x: pageX, y: pageY });
  };

  const handleTouchEnd = (event: GestureResponderEvent) => {
    if (!touchStart) return;

    const { pageX, pageY } = event.nativeEvent;
    const deltaX = pageX - touchStart.x;
    const deltaY = pageY - touchStart.y;
    const threshold = 50;

    let direction: Direction | null = null;

    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      if (Math.abs(deltaX) > threshold) {
        direction = deltaX > 0 ? 'RIGHT' : 'LEFT';
      }
    } else {
      if (Math.abs(deltaY) > threshold) {
        direction = deltaY > 0 ? 'DOWN' : 'UP';
      }
    }

    if (direction && !gameState.gameOver) {
      const newState = move(gameState, direction);
      movesCountRef.current += 1;
      setGameState(newState);
    }

    setTouchStart(null);
  };

  useEffect(() => {
    if ((gameState.gameOver || gameState.won) && !matchSavedRef.current) {
      matchSavedRef.current = true;
      
      const endTime = new Date();
      const duration = Math.floor((endTime.getTime() - startTimeRef.current.getTime()) / 1000);
      
      // Encontrar la ficha más alta
      let highestTile = 0;
      gameState.grid.flat().forEach(tile => {
        if (tile && tile.value > highestTile) {
          highestTile = tile.value;
        }
      });

      const match: Game2048Match = {
        matchId: generateUUID(),
        playerId: user?.player_id || 'local-player',
        score: gameState.score,
        moves: movesCountRef.current,
        highestTile,
        won: gameState.won,
        duration,
        startTime: startTimeRef.current.toISOString(),
        endTime: endTime.toISOString(),
        synced: false,
        createdAt: new Date().toISOString(),
      };

      console.log(`[2048] 🎮 Partida finalizada - Score: ${gameState.score}, Movimientos: ${movesCountRef.current}`);

      // Registrar la partida localmente
      recordMatch(match);

      // Enviar la puntuación al backend si el usuario está autenticado
      if (user?.player_id) {
        submitScore(user.player_id, gameState.score, highestTile, movesCountRef.current, gameState.won, duration)
          .then(async () => {
            console.log('[2048] ✅ Puntuación enviada al servidor');
            try {
              await markGame2048MatchAsSynced(match.matchId);
            } catch (err) {
              console.warn('[2048] ⚠️ No se pudo marcar la partida como sincronizada localmente:', err);
            }
          })
          .catch(error => {
            console.error('[2048] ❌ Error enviando puntuación:', error.message);
          });
      }
    }
  }, [gameState.gameOver, gameState.won, gameState.score, user, recordMatch]);

  // Manejar el botón de retroceso del móvil SOLO cuando la pantalla esté enfocada
  useFocusEffect(
    useCallback(() => {
      const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
        const goToMenu = () => {
          router.replace('/(tabs)/menu2048');
        };

        // Mostrar confirmación si hay partida en curso
        if (!gameState.gameOver && gameState.score > 0) {
          Alert.alert(
            '¿Salir del juego?',
            'Tu progreso actual se perderá si sales ahora.',
            [
              { text: 'Cancelar', style: 'cancel' },
              {
                text: 'Salir',
                style: 'destructive',
                onPress: goToMenu,
              },
            ]
          );
          return true; // Prevenir el comportamiento por defecto
        }

        // Si no hay partida, ir directamente al menú de 2048
        goToMenu();
        return true;
      });

      return () => backHandler.remove();
    }, [router, gameState.gameOver, gameState.score])
  );

  const handleReset = useCallback(() => {
    // Iniciar nueva partida con ID único
    setGameState(initGame());
    startTimeRef.current = new Date();
    movesCountRef.current = 0;
    matchSavedRef.current = false;
    setEndReason(null);
    setRemainingTime(timerDuration);
  }, [timerDuration]);

  const handleResetWithConfirmation = useCallback(() => {
    Alert.alert(
      'Reiniciar Juego',
      '¿Estás seguro de que quieres reiniciar el juego? Tu progreso actual se perderá.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reiniciar',
          style: 'destructive',
          onPress: handleReset,
        },
      ]
    );
  }, [handleReset]);

  const handleSurrender = useCallback(() => {
    if (matchSavedRef.current) return;

    matchSavedRef.current = true;

    const endTime = new Date();
    const duration = Math.floor((endTime.getTime() - startTimeRef.current.getTime()) / 1000);

    let highestTile = 0;
    gameState.grid.flat().forEach(tile => {
      if (tile && tile.value > highestTile) {
        highestTile = tile.value;
      }
    });

    const match: Game2048Match = {
      matchId: generateUUID(),
      playerId: user?.player_id || 'local-player',
      score: gameState.score,
      moves: movesCountRef.current,
      highestTile,
      won: false,
      duration,
      startTime: startTimeRef.current.toISOString(),
      endTime: endTime.toISOString(),
      synced: false,
      createdAt: new Date().toISOString(),
    };

    console.log('[2048] 🏳️ Jugador se rinde - registrando partida', match);

    // Guardar localmente y en servidor si aplica
    recordMatch(match);

    if (user?.player_id) {
      submitScore(user.player_id, match.score, match.highestTile, match.moves, match.won, match.duration)
        .then(async () => {
          console.log('[2048] ✅ Puntuación (rendición) enviada');
          try {
            await markGame2048MatchAsSynced(match.matchId);
          } catch (err) {
            console.warn('[2048] ⚠️ No se pudo marcar la partida como sincronizada localmente:', err);
          }
        })
        .catch(err => console.error('[2048] ❌ Error enviando puntuación (rendición):', err.message));
    }
    // Volver al menú de 2048 después de rendirse
    router.replace('/(tabs)/menu2048');
  }, [gameState, recordMatch, user]);

  const handleBackToMenu = useCallback(() => {
    router.replace('/(tabs)/menu2048');
  }, [router]);

  const handleUndo = useCallback(() => {
    if (gameState.canUndo) {
      const newState = undo(gameState);
      setGameState(newState);
    }
  }, [gameState]);

  const handleContinue = useCallback(() => {
    setGameState({ ...gameState, won: false });
  }, [gameState]);

  const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>2048</Text>
          <Text style={styles.subtitle}>Desliza para combinar fichas</Text>
        </View>
        
        <View style={styles.scoreContainer}>
          <Text style={styles.scoreLabel}>PUNTUACIÓN</Text>
          <Text style={styles.scoreValue}>{gameState.score}</Text>
        </View>

        {timerDuration > 0 && (
          <View style={styles.timerContainer}>
            <Text style={styles.timerLabel}>TIEMPO</Text>
            <Text style={styles.timerValue}>{formatTime(remainingTime)}</Text>
          </View>
        )}
      </View>

      {/* Botones de control */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.button, styles.undoButton, !gameState.canUndo && styles.buttonDisabled]}
          onPress={handleUndo}
          disabled={!gameState.canUndo}
        >
          <Text style={styles.buttonText}>↶ Deshacer</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.button, styles.surrenderButton]} onPress={() => {
          Alert.alert('Rendirse', '¿Quieres rendirte y registrar la partida como perdida?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Rendirse', style: 'destructive', onPress: handleSurrender },
          ]);
        }}>
          <Text style={styles.buttonText}>🏳️ Rendirse</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.button, styles.resetButton]} onPress={handleResetWithConfirmation}>
          <Text style={styles.buttonText}>↻ Reiniciar</Text>
        </TouchableOpacity>
      </View>

      {/* Tablero de juego */}
      <View
        style={styles.boardContainer}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <Board2048 grid={gameState.grid} />
      </View>

      {/* Overlay de victoria */}
      {gameState.won && (
        <View style={styles.overlay}>
          <View style={styles.overlayContent}>
            <Text style={styles.overlayTitle}>🎉 ¡Ganaste!</Text>
            <Text style={styles.overlayMessage}>¡Alcanzaste la ficha 2048!</Text>
            <Text style={styles.overlayScore}>Puntuación: {gameState.score}</Text>
            <View style={styles.overlayButtons}>
              <TouchableOpacity style={[styles.button, styles.continueButton]} onPress={handleContinue}>
                <Text style={styles.buttonText}>Continuar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button, styles.retryButton]} onPress={handleReset}>
                <Text style={styles.buttonText}>🔄 Nuevo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button, styles.menuButton]} onPress={handleBackToMenu}>
                <Text style={styles.buttonText}>🏠 Menú</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Overlay de game over */}
      {gameState.gameOver && (
        <View style={styles.overlay}>
          <View style={styles.overlayContent}>
            <Text style={styles.overlayTitle}>
              {endReason === 'timeout' ? '⏰ Tiempo agotado' : '😢 Game Over'}
            </Text>
            <Text style={styles.overlayMessage}>
              {endReason === 'timeout'
                ? `Tiempo agotado. Puntuación final: ${gameState.score}`
                : `Puntuación final: ${gameState.score}`}
            </Text>
            <Text style={styles.overlayScore}>Movimientos: {movesCountRef.current}</Text>
            
            <View style={styles.overlayButtons}>
              <TouchableOpacity 
                style={[styles.button, styles.retryButton]} 
                onPress={handleReset}
              >
                <Text style={styles.buttonText}>🔄 Reintentar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.button, styles.menuButton]} 
                onPress={handleBackToMenu}
              >
                <Text style={styles.buttonText}>🏠 Menú</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Instrucciones */}
      <View style={styles.instructions}>
        <Text style={styles.instructionsTitle}>📱 Cómo jugar:</Text>
        <Text style={styles.instructionsText}>
          • Desliza en cualquier dirección para mover las fichas{'\n'}
          • Cuando dos fichas con el mismo número se tocan, se fusionan{'\n'}
          • ¡Alcanza la ficha 2048 para ganar!
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8EF',
    alignItems: 'center',
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '90%',
    marginBottom: 20,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#776E65',
  },
  subtitle: {
    fontSize: 12,
    color: '#776E65',
    marginTop: 4,
  },
  scoreContainer: {
    backgroundColor: '#BBADA0',
    borderRadius: 8,
    padding: 12,
    minWidth: 100,
    alignItems: 'center',
  },
  timerContainer: {
    alignItems: 'flex-end',
    marginLeft: 10,
  },
  timerLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#776E65',
  },
  timerValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#776E65',
  },
  scoreLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#EEE4DA',
    letterSpacing: 1,
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 4,
  },
  controls: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  button: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 120,
    alignItems: 'center',
  },
  undoButton: {
    backgroundColor: '#8F7A66',
  },
  resetButton: {
    backgroundColor: '#8F7A66',
  },
  surrenderButton: {
    backgroundColor: '#D9534F',
  },
  continueButton: {
    backgroundColor: '#EDC22E',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#F9F6F2',
    fontSize: 14,
    fontWeight: 'bold',
  },
  boardContainer: {
    marginBottom: 20,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  overlayContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    minWidth: 300,
  },
  overlayTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#776E65',
    marginBottom: 12,
  },
  overlayMessage: {
    fontSize: 18,
    color: '#776E65',
    marginBottom: 8,
    textAlign: 'center',
  },
  overlayScore: {
    fontSize: 16,
    color: '#9E9E9E',
    marginBottom: 24,
    textAlign: 'center',
  },
  overlayButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  retryButton: {
    backgroundColor: '#EDC22E',
    minWidth: 110,
  },
  menuButton: {
    backgroundColor: '#8F7A66',
    minWidth: 110,
  },
  continueButton: {
    backgroundColor: '#87CEEB',
    minWidth: 110,
  },
  instructions: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    width: '90%',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#776E65',
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 13,
    color: '#776E65',
    lineHeight: 20,
  },
});

import { Chess, Move } from 'chess.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { makeBestMove } from '../app/utils/chess-ai';

export interface GameState {
  id: string;
  game: Chess;
  type: 'pvp' | 'ai';
  aiDifficulty?: number;
  createdAt: number;
  isGameOver: boolean;
  history: Move[];
}

// Almacenamos múltiples juegos por tipo
const gameInstances = new Map<string, GameState>();

export const useGameState = (gameType?: 'pvp' | 'ai', aiDifficulty?: number) => {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const initializedRef = useRef(false);

  const createNewGame = useCallback((type: 'pvp' | 'ai' = 'pvp', difficulty?: number): GameState => {
    const gameKey = `${type}_${difficulty || 'pvp'}`;
    const id = `game_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const game = new Chess();
    const newGameState: GameState = {
      id,
      game,
      type,
      aiDifficulty: difficulty,
      createdAt: Date.now(),
      isGameOver: false,
      history: [],
    };
    
    gameInstances.set(gameKey, newGameState);
    setGameState(newGameState);
    
    console.log(`Nueva partida creada: ${id}, Tipo: ${type}, Dificultad: ${difficulty}`);
    return newGameState;
  }, []);

  const getGame = (type: 'pvp' | 'ai', difficulty?: number): GameState | null => {
    const gameKey = `${type}_${difficulty || 'pvp'}`;
    return gameInstances.get(gameKey) || null;
  };

  const deleteGame = (type?: 'pvp' | 'ai', difficulty?: number) => {
    if (type) {
      const gameKey = `${type}_${difficulty || 'pvp'}`;
      gameInstances.delete(gameKey);
      if (gameState?.id === gameInstances.get(gameKey)?.id) {
        setGameState(null);
      }
    } else if (gameState) {
      const gameKey = `${gameState.type}_${gameState.aiDifficulty || 'pvp'}`;
      gameInstances.delete(gameKey);
      setGameState(null);
    }
  };

  const resetGame = useCallback((): GameState => {
    if (!gameState) {
        return createNewGame(gameType, aiDifficulty);
    }
    
    const gameKey = `${gameState.type}_${gameState.aiDifficulty || 'pvp'}`;
    const game = new Chess();
    const resetState: GameState = {
      ...gameState,
      game,
      isGameOver: false,
      history: [],
      createdAt: Date.now()
    };
    
    gameInstances.set(gameKey, resetState);
    setGameState(resetState);
    return resetState;
  }, [gameState, gameType, aiDifficulty, createNewGame]);

  // Cargar juego existente o crear uno nuevo cuando cambien los parámetros
  useEffect(() => {
    if (gameType && !initializedRef.current) {
      const gameKey = `${gameType}_${aiDifficulty || 'pvp'}`;
      const existingGame = gameInstances.get(gameKey);
      
      if (existingGame) {
        console.log(`Cargando partida existente: ${existingGame.id}`);
        setGameState(existingGame);
      } else {
        console.log(`Creando nueva partida para: ${gameType}, dificultad: ${aiDifficulty}`);
        const newGame = createNewGame(gameType, aiDifficulty);
        setGameState(newGame);
      }
      initializedRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameType, aiDifficulty]);

  const makeAiMove = useCallback((game: Chess) => {
    if (!gameState || gameState.type !== 'ai' || game.turn() !== 'b' || gameState.aiDifficulty === undefined) {
      return;
    }

    const bestMove = makeBestMove(game, gameState.aiDifficulty);

    if (bestMove) {
      game.move(bestMove);
      const newGameState = {
        ...gameState,
        game,
        history: game.history({ verbose: true }),
        isGameOver: game.isGameOver(),
      };
      setGameState(newGameState);

      if (newGameState.isGameOver) {
        showGameOverAlert(game);
      }
    }
  }, [gameState]);

  const showGameOverAlert = (game: Chess) => {
    let message = 'La partida ha terminado.';
    if (game.isCheckmate()) {
      message = `¡Jaque mate! El jugador con las piezas ${game.turn() === 'w' ? 'negras' : 'blancas'} gana.`;
    } else if (game.isDraw()) {
      message = '¡Tablas! La partida es un empate.';
    } else if (game.isStalemate()) {
      message = '¡Tablas por ahogado!';
    } else if (game.isThreefoldRepetition()) {
      message = '¡Tablas por triple repetición!';
    }
    Alert.alert('Fin de la Partida', message);
  };

  return {
    gameState,
    setGameState,
    createNewGame,
    deleteGame,
    resetGame,
    getGame,
    makeAiMove,
    showGameOverAlert,
  };
};

// Helper fuera del hook para comprobar si existe una partida guardada
export const getSavedGameKey = (type: 'pvp' | 'ai', difficulty?: number) => {
  return `${type}_${difficulty || 'pvp'}`;
};

export const hasSavedGame = (type: 'pvp' | 'ai', difficulty?: number) => {
  const key = getSavedGameKey(type, difficulty);
  return gameInstances.has(key);
};

// Devuelve la GameState guardada (si existe) para la key indicada
export const getSavedGame = (type: 'pvp' | 'ai', difficulty?: number) => {
  const key = getSavedGameKey(type, difficulty);
  return gameInstances.get(key) || null;
};

// Para AI: devuelve la partida AI más reciente entre las guardadas (por createdAt).
export const getMostRecentAIGame = () => {
  let mostRecent: GameState | null = null;
  for (const [, state] of gameInstances.entries()) {
    if (state.type === 'ai') {
      if (!mostRecent || state.createdAt > mostRecent.createdAt) {
        mostRecent = state;
      }
    }
  }
  return mostRecent;
};

// Helper para eliminar una partida guardada (fuera del hook)
export const deleteGame = (type: 'pvp' | 'ai', difficulty?: number) => {
  const gameKey = `${type}_${difficulty || 'pvp'}`;
  gameInstances.delete(gameKey);
  console.log(`Partida eliminada: ${gameKey}`);
};
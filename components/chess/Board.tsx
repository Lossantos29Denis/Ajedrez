import { Chess, Square } from "chess.js";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getBestMoveAsync } from "../../app/utils/chess-ai";

const BOARD_SIZE = 8;
const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];

interface BoardProps {
  game: Chess;
  onTimeOut: (player: 'white' | 'black') => void;
  onTurnChange?: (currentTurn: 'white' | 'black') => void;
  onGameUpdate?: (game: Chess) => void;
  isVsAI?: boolean;
  isAITurn?: boolean;
  aiDifficulty?: number;
  boardTheme?: 'classic' | 'green' | 'blue' | 'dark' | 'wood';
  showLegalMoves?: boolean;
  highlightLastMove?: boolean;
  animations?: boolean;
  enableUndo?: boolean;
  autoPromoteToQueen?: boolean;
  isMultiplayer?: boolean;
  playerColor?: 'white' | 'black';
}

export default function Board({ 
  game, 
  onTimeOut, 
  onTurnChange, 
  onGameUpdate,
  isVsAI = false, 
  isAITurn = false,
  aiDifficulty = 2,
  boardTheme = 'classic',
  showLegalMoves = true,
  highlightLastMove = true,
  animations = true,
  enableUndo = true,
  autoPromoteToQueen = true,
  isMultiplayer = false,
  playerColor = 'white'
}: BoardProps) {
  useEffect(() => {
    try {
      console.log('[Board] mount - isVsAI=', isVsAI, 'isAITurn=', isAITurn, 'aiDifficulty=', aiDifficulty, 'fen=', game.fen());
    } catch (e) { /* ignore */ }
  }, []);
  const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = useWindowDimensions();
  
  // Memoizar cálculos del tablero
  const boardMetrics = useMemo(() => {
    const BOARD_MARGIN = Math.max(SCREEN_WIDTH * 0.03, 12);
    const availableWidth = SCREEN_WIDTH - (BOARD_MARGIN * 2);
    const availableHeight = SCREEN_HEIGHT * 0.65;
    
    const BOARD_CONTAINER_SIZE = Math.min(availableWidth, availableHeight);
    const SQUARE_SIZE = Math.floor(BOARD_CONTAINER_SIZE / BOARD_SIZE);
    
    return {
      BOARD_MARGIN,
      BOARD_CONTAINER_SIZE,
      SQUARE_SIZE
    };
  }, [SCREEN_WIDTH, SCREEN_HEIGHT]);

  const { BOARD_CONTAINER_SIZE, SQUARE_SIZE } = boardMetrics;

  const [board, setBoard] = useState(game.board());
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [turn, setTurn] = useState(game.turn());
  const [legalMoves, setLegalMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [isAIThinking, setIsAIThinking] = useState(false);
  const aiThinkingRef = useRef(false);
  const isMountedRef = useRef(true);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Limpiar timeouts pendientes al desmontar
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      // Limpiar todos los timeouts pendientes
      pendingTimeoutsRef.current.forEach(timeoutId => clearTimeout(timeoutId));
      pendingTimeoutsRef.current = [];
    };
  }, []);

  // Sincronizar con el juego prop
  useEffect(() => {
    setBoard(game.board());
    setTurn(game.turn());
    
    // Actualizar último movimiento
    const history = game.history({ verbose: true });
    if (history.length > 0) {
      const last = history[history.length - 1];
      setLastMove({ from: last.from, to: last.to });
    } else {
      setLastMove(null);
    }
  }, [game]);

  // Función para validar y convertir a Square
  const toSquare = useCallback((square: string): Square | null => {
    if (square.length !== 2) return null;
    const file = square[0];
    const rank = square[1];
    
    if (files.includes(file) && ranks.includes(rank)) {
      return square as Square;
    }
    return null;
  }, []);

  const makeAIMove = useCallback(() => {
    if (game.isGameOver()) return;

    if (aiThinkingRef.current) {
      console.log('[Board] AI already thinking, skipping');
      return;
    }

    try {
      aiThinkingRef.current = true;
      setIsAIThinking(true);
      console.log('[Board] AI thinking start');

      // Llamada asíncrona no bloqueante
      (async () => {
        try {
          // Crear una copia del juego para la IA usando el FEN actual
          const aiGameCopy = new Chess(game.fen());
          const aiMove = await getBestMoveAsync(aiGameCopy, aiDifficulty);
          
          if (!aiMove) {
            console.error('[Board] AI returned no move');
            aiThinkingRef.current = false;
            setIsAIThinking(false);
            return;
          }

          // Pequeña pausa para animación
          const timeoutId = setTimeout(() => {
            // Verificar si el componente sigue montado
            if (!isMountedRef.current) {
              console.log('[Board] Component unmounted, skipping AI move execution');
              return;
            }

            try {
              // Hacer el movimiento en la copia para obtener el movimiento completo
              const aiGameForMove = new Chess(game.fen());
              const moveResult = aiGameForMove.move(aiMove);
              
              if (moveResult) {
                // Cargar el estado resultante en el juego original
                game.load(aiGameForMove.fen());
                setBoard(game.board());
                setTurn(game.turn());

                // Actualizar último movimiento usando el objeto moveResult
                setLastMove({ from: moveResult.from, to: moveResult.to });

                onGameUpdate?.(game);
                console.log(`[Board] IA movió: ${aiMove} (${moveResult.from} -> ${moveResult.to})`);
              } else {
                console.error(`[Board] Error: La IA intentó un movimiento inválido: ${aiMove}`);
              }
            } catch (err) {
              console.error('[Board] Error al ejecutar movimiento de IA:', err);
            } finally {
              // CRÍTICO: Siempre resetear el flag, incluso si hay error
              aiThinkingRef.current = false;
              setIsAIThinking(false);
              console.log('[Board] AI thinking end');
              
              // Remover el timeout de la lista de pendientes
              const index = pendingTimeoutsRef.current.indexOf(timeoutId);
              if (index > -1) {
                pendingTimeoutsRef.current.splice(index, 1);
              }
            }
          }, 400);
          
          // Agregar timeout a la lista de pendientes
          pendingTimeoutsRef.current.push(timeoutId);
        } catch (err) {
          console.error('[Board] Error en async AI move:', err);
          aiThinkingRef.current = false;
          setIsAIThinking(false);
        }
      })();
    } catch (error) {
      console.error('[Board] Error en movimiento de IA (outer):', error);
      aiThinkingRef.current = false;
      setIsAIThinking(false);
    }
  }, [aiDifficulty, game, onGameUpdate]);

  // Calcular movimientos legales cuando se selecciona una pieza
  useEffect(() => {
    if (selectedSquare && showLegalMoves) {
      const moves = game.moves({ 
        square: selectedSquare, 
        verbose: true 
      });
      setLegalMoves(moves.map(move => move.to));
    } else {
      setLegalMoves([]);
    }
  }, [selectedSquare, game, showLegalMoves]);

  // Efecto para el movimiento de la IA
  useEffect(() => {
    // Ejecutar la IA siempre que estemos en modo vs IA y sea el turno de negras.
    // No depender únicamente de la prop isAITurn (puede desincronizarse); el tablero
    // puede determinar localmente que es turno de la IA y ejecutar makeAIMove.
    if (isVsAI && turn === 'b' && !game.isGameOver()) {
      makeAIMove();
    }
  }, [isAITurn, turn, isVsAI, game, makeAIMove]);

  // Notificar cambio de turno
  useEffect(() => {
    onTurnChange?.(turn === 'w' ? 'white' : 'black');
  }, [turn, onTurnChange]);

  const onSquarePress = useCallback((square: string) => {
    const squareAsSquare = toSquare(square);
    if (!squareAsSquare) return;

    // ⚠️ CRÍTICO: En modo IA, SOLO permitir input durante turno de blancas (jugador)
    // Bloquear completamente cualquier interacción durante turno de negras (IA)
    if (isVsAI && turn === 'b') {
      console.log('[Board] Blocking input - AI turn');
      return;
    }

    // En modo multiplayer, solo permitir mover en el turno del jugador
    if (isMultiplayer) {
      const currentTurn = game.turn() === 'w' ? 'white' : 'black';
      if (currentTurn !== playerColor) {
        console.log('[Board] Blocking input - Not your turn in multiplayer');
        return;
      }
    }

    // Si la IA está pensando, bloquear input del jugador para evitar carreras
    if (isAIThinking) {
      console.log('[Board] Blocking input - AI thinking');
      return;
    }

    // En modo IA, verificar NUEVAMENTE que es turno de blancas antes de permitir movimiento
    if (isVsAI && game.turn() !== 'w') {
      console.log('[Board] Blocking input - Not player turn');
      return;
    }

    if (selectedSquare) {
      try {
        const move = game.move({ 
          from: selectedSquare,
          to: squareAsSquare,
          promotion: autoPromoteToQueen ? 'q' : undefined
        });
        
        if (move) {
          // Actualizar estado del tablero y último movimiento
          setBoard(game.board());
          setTurn(game.turn());
          setSelectedSquare(null);
          setLegalMoves([]);

          // move tiene la info del movimiento ejecutado
          setLastMove({ from: move.from, to: move.to });

          onGameUpdate?.(game);
          return;
        }
      } catch {
        // Movimiento inválido
      }
      setSelectedSquare(null);
    } else {
      // Seleccionar pieza si es del color correcto
      const piece = game.get(squareAsSquare);
      if (piece && piece.color === turn) {
        setSelectedSquare(squareAsSquare);
      }
    }
  }, [selectedSquare, turn, isVsAI, isMultiplayer, playerColor, toSquare, onGameUpdate, game, autoPromoteToQueen, isAIThinking]);

  const getPieceSymbol = useCallback((piece: any) => {
    if (!piece) return '';
    
    const symbols: Record<string, string> = {
      p: '♟', r: '♜', n: '♞', b: '♝', q: '♛', k: '♚',
      P: '♙', R: '♖', N: '♘', B: '♗', Q: '♕', K: '♔'
    };
    
    return symbols[piece.type] || piece.type.toUpperCase();
  }, []);

  const getPieceColor = useCallback((piece: any) => {
    return piece.color === 'w' ? '#FFFFFF' : '#000000';
  }, []);

  const getSquareColor = useCallback((
    rowIndex: number, 
    colIndex: number, 
    isSelected: boolean, 
    isLegalMove: boolean, 
    isLastMove: boolean
  ) => {
    let baseColor = '';
    
    // Determinar colores según el tema
    switch (boardTheme) {
      case 'green':
        baseColor = (rowIndex + colIndex) % 2 === 0 ? '#B0C4B1' : '#8A9A8B';
        break;
      case 'blue':
        baseColor = (rowIndex + colIndex) % 2 === 0 ? '#A7C7E7' : '#779ECB';
        break;
      case 'dark':
        baseColor = (rowIndex + colIndex) % 2 === 0 ? '#769656' : '#556B2F';
        break;
      case 'wood':
        baseColor = (rowIndex + colIndex) % 2 === 0 ? '#D2B48C' : '#A0522D';
        break;
      default: // classic
        baseColor = (rowIndex + colIndex) % 2 === 0 ? '#F0D9B5' : '#B58863';
    }

    if (isSelected) return '#FFD700';
    if (isLastMove && highlightLastMove) return '#90EE90';
    if (isLegalMove && showLegalMoves) return '#FFB6C1';
    
    return baseColor;
  }, [boardTheme, highlightLastMove, showLegalMoves]);

  // Memoizar estilos responsivos
  const responsiveStyles = useMemo(() => {
    const getFontSize = (baseSize: number) => {
      const scale = Math.min(SCREEN_WIDTH / 375, 1.5);
      return Math.max(baseSize * scale, baseSize * 0.7);
    };

    return {
      rankLabel: { fontSize: getFontSize(10) },
      fileLabel: { fontSize: getFontSize(10) },
      pieceText: { fontSize: SQUARE_SIZE * 0.6 },
    };
  }, [SCREEN_WIDTH, SQUARE_SIZE]);

  // Memoizar componentes de filas del tablero para mejor rendimiento
  const renderBoardRow = useCallback((row: any[], rowIndex: number) => (
    <View key={rowIndex} style={{ flexDirection: "row" }}>
      {row.map((square, colIndex) => {
        const squareName = `${files[colIndex]}${ranks[rowIndex]}`;
        const isSelected = selectedSquare === squareName;
        const isLegalMove = legalMoves.includes(squareName);
        
        // CORRECCIÓN: Asegurar que isLastMove siempre sea boolean
        const isLastMove = Boolean(
          lastMove && 
          (lastMove.from === squareName || lastMove.to === squareName)
        );
        
        const squareColor = getSquareColor(
          rowIndex, 
          colIndex, 
          isSelected, 
          isLegalMove, 
          isLastMove
        );
        
        return (
          <TouchableOpacity
            key={colIndex}
            style={[
              styles.square,
              { 
                width: SQUARE_SIZE, 
                height: SQUARE_SIZE,
                backgroundColor: squareColor 
              },
              isSelected && styles.selectedSquare,
            ]}
            onPress={() => onSquarePress(squareName)}
            disabled={isVsAI && turn === 'b'}
          >
            {square && (
              <Text style={[
                styles.pieceText,
                { 
                  fontSize: responsiveStyles.pieceText.fontSize,
                  color: getPieceColor(square) 
                },
                isSelected && styles.selectedPiece
              ]}>
                {getPieceSymbol(square)}
              </Text>
            )}
            {isLegalMove && showLegalMoves && !square && (
              <View style={styles.legalMoveIndicator} />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  ), [
    SQUARE_SIZE, 
    selectedSquare, 
    legalMoves, 
    lastMove, 
    getSquareColor, 
    onSquarePress, 
    isVsAI, 
    turn, 
    getPieceColor, 
    getPieceSymbol, 
    responsiveStyles, 
    showLegalMoves
  ]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Tablero */}
        <View style={styles.board}>
          {/* Números a la izquierda */}
          <View style={[styles.rankLabels, { height: BOARD_CONTAINER_SIZE }]}>
            {ranks.map((rank) => (
              <Text key={rank} style={[
                styles.rankLabel, 
                responsiveStyles.rankLabel,
                { height: SQUARE_SIZE, lineHeight: SQUARE_SIZE }
              ]}>
                {rank}
              </Text>
            ))}
          </View>

          {/* Tablero de ajedrez */}
          <View style={[
            styles.chessBoard,
            {
              width: BOARD_CONTAINER_SIZE,
              height: BOARD_CONTAINER_SIZE,
              borderWidth: Math.max(2, SCREEN_WIDTH * 0.008)
            }
          ]}>
            {board.map((row, rowIndex) => renderBoardRow(row, rowIndex))}
          </View>
        </View>

        {/* Letras debajo */}
        <View style={[styles.fileLabels, { marginTop: SCREEN_HEIGHT * 0.01 }]}>
          {files.map((file) => (
            <Text key={file} style={[
              styles.fileLabel, 
              responsiveStyles.fileLabel,
              { width: SQUARE_SIZE }
            ]}>
              {file}
            </Text>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0d1b2a",
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  board: {
    flexDirection: "row",
    alignItems: "center",
  },
  chessBoard: {
    flexDirection: "column",
    borderColor: "#8B4513",
    backgroundColor: "#8B4513",
    borderRadius: 6,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  square: {
    justifyContent: "center",
    alignItems: "center",
  },
  pieceText: {
    fontWeight: "bold",
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  selectedSquare: {
    borderWidth: 3,
    borderColor: "#FFA500",
  },
  selectedPiece: {
    textShadowColor: 'rgba(255, 165, 0, 0.8)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  legalMoveIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  rankLabels: {
    marginRight: 6,
    justifyContent: "space-between",
  },
  rankLabel: {
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  fileLabels: {
    flexDirection: "row",
    justifyContent: "center",
  },
  fileLabel: {
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
});
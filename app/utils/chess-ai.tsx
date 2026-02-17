import { Chess } from "chess.js";

// Valores de piezas (centipawns)
const PIECE_VALUES: Record<string, number> = {
  p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000,
};

// Tablas de posición simples para peones
const PAWN_TABLE = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5,  5, 10, 25, 25, 10,  5,  5,
  0,  0,  0, 20, 20,  0,  0,  0,
  5, -5,-10,  0,  0,-10, -5,  5,
  5, 10, 10,-20,-20, 10, 10,  5,
  0,  0,  0,  0,  0,  0,  0,  0
];

function evaluateBoard(chess: Chess): number {
  let score = 0;
  const board = chess.board();
  
  // Evaluar material y posición
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const piece = board[i][j];
      if (!piece) continue;
      
      const value = PIECE_VALUES[piece.type];
      const sign = piece.color === "w" ? 1 : -1;
      
      // Valor material
      score += value * sign;
      
      // Valor posicional (solo peones por simplicidad)
      if (piece.type === 'p') {
        const index = piece.color === 'w' ? (7 - i) * 8 + j : i * 8 + j;
        score += PAWN_TABLE[index] * sign;
      }
    }
  }
  
  // Ventaja para el jugador al que le toca mover
  score += chess.turn() === 'w' ? 10 : -10;
  
  return score;
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  isMax: boolean,
  startTime: number,
  timeLimitMs: number
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  // Si excedemos el tiempo límite, regresar evaluación estática para evitar bloqueos
  if (Date.now() - startTime > timeLimitMs) {
    return evaluateBoard(chess);
  }
  const moves = chess.moves({ verbose: true });
  // Ordenar movimientos para considerar primero capturas (reduce ramas malas)
  moves.sort((a: any, b: any) => {
    const aCapture = a.captured ? 1 : 0;
    const bCapture = b.captured ? 1 : 0;
    return bCapture - aCapture;
  });
  let bestEval = isMax ? -Infinity : Infinity;

  for (const move of moves) {
  chess.move(move);
  const evalScore = minimax(chess, depth - 1, alpha, beta, !isMax, startTime, timeLimitMs);
  chess.undo();

    if (isMax) {
      bestEval = Math.max(bestEval, evalScore);
      alpha = Math.max(alpha, evalScore);
    } else {
      bestEval = Math.min(bestEval, evalScore);
      beta = Math.min(beta, evalScore);
    }

    // Poda alfa-beta
    if (beta <= alpha) {
      break;
    }
  }

  return bestEval;
}

export function makeBestMove(chess: Chess, difficulty: number): string {
  const moves = chess.moves();
  if (moves.length === 0) return "";

  // Nivel fácil → completamente aleatorio
  if (difficulty === 1) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  // Configurar profundidad según dificultad
  const depthConfig = {
    2: 1, // Medio: profundidad 1
    3: 2, // Difícil: profundidad 2
    4: 3  // Experto: profundidad 3
  };

  const depth = depthConfig[difficulty as keyof typeof depthConfig] || 2;
  const isMaximizing = chess.turn() === 'w';

  let bestMove = moves[0];
  let bestEval = isMaximizing ? -Infinity : Infinity;

  // Time limit heuristics (ms) por dificultad para evitar bloqueos
  const baseTimePerDepth = 300; // ms por profundidad
  const startTime = Date.now();
  const timeLimitMs = baseTimePerDepth * depth;

  for (const move of moves) {
    chess.move(move);
    const evalScore = minimax(
      chess,
      depth - 1,
      -Infinity,
      Infinity,
      !isMaximizing,
      startTime,
      timeLimitMs
    );
    chess.undo();

    // Si se excedió el tiempo, romper y retornar la mejor encontrada hasta ahora
    if (Date.now() - startTime > timeLimitMs) {
      break;
    }

    if ((isMaximizing && evalScore > bestEval) || 
        (!isMaximizing && evalScore < bestEval)) {
      bestEval = evalScore;
      bestMove = move;
    }
  }

  return bestMove;
}

// Versión asíncrona de la búsqueda que cede el hilo periódicamente
export async function getBestMoveAsync(chess: Chess, difficulty: number): Promise<string> {
  // Crear una copia para no modificar el original
  const chessCopy = new Chess(chess.fen());
  const moves = chessCopy.moves();
  if (moves.length === 0) return "";

  if (difficulty === 1) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const depthConfig = {
    2: 1,
    3: 2,
    4: 3
  };
  const depth = depthConfig[difficulty as keyof typeof depthConfig] || 2;

  // Time and cooperative yield settings
  const baseTimePerDepth = 300;
  const startTime = Date.now();
  const timeLimitMs = baseTimePerDepth * depth;
  let nodes = 0;

  async function minimaxAsync(chessNode: Chess, depthLeft: number, alpha: number, beta: number, isMax: boolean): Promise<number> {
    // Cooperative yielding
    if ((nodes & 1023) === 0) {
      await new Promise(res => setTimeout(res, 0));
    }
    nodes++;

    if (depthLeft === 0 || chessNode.isGameOver()) {
      return evaluateBoard(chessNode);
    }

    if (Date.now() - startTime > timeLimitMs) {
      return evaluateBoard(chessNode);
    }

    const movesList = chessNode.moves({ verbose: true });
    movesList.sort((a: any, b: any) => (b.captured ? 1 : 0) - (a.captured ? 1 : 0));

    let bestEval = isMax ? -Infinity : Infinity;

    for (const mv of movesList) {
      chessNode.move(mv);
      const evalScore = await minimaxAsync(chessNode, depthLeft - 1, alpha, beta, !isMax);
      chessNode.undo();

      if (isMax) {
        bestEval = Math.max(bestEval, evalScore);
        alpha = Math.max(alpha, evalScore);
      } else {
        bestEval = Math.min(bestEval, evalScore);
        beta = Math.min(beta, evalScore);
      }

      if (beta <= alpha) break;

      // If time exceeded, break early
      if (Date.now() - startTime > timeLimitMs) break;
    }

    return bestEval;
  }

  const isMaximizing = chessCopy.turn() === 'w';
  let bestMove = moves[0];
  let bestEval = isMaximizing ? -Infinity : Infinity;

  for (const mv of moves) {
    chessCopy.move(mv);
    const evalScore = await minimaxAsync(chessCopy, depth - 1, -Infinity, Infinity, !isMaximizing);
    chessCopy.undo();

    if ((isMaximizing && evalScore > bestEval) || (!isMaximizing && evalScore < bestEval)) {
      bestEval = evalScore;
      bestMove = mv;
    }

    if (Date.now() - startTime > timeLimitMs) break;
  }

  const elapsed = Date.now() - startTime;
  console.log(`[chess-ai] getBestMoveAsync chosen=${bestMove} eval=${bestEval} timeMs=${elapsed} nodesApprox=${nodes}`);
  return bestMove;
}
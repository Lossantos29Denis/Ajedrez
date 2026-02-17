/**
 * Lógica del juego 2048
 * Gestiona el tablero, movimientos, puntuación y estado del juego
 */

export interface Tile {
  value: number;
  row: number;
  col: number;
  merged: boolean;
  previousRow: number;
  previousCol: number;
  animationProgress: number;
  id: string; // Para React keys
}

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface GameState {
  grid: (Tile | null)[][];
  score: number;
  gameOver: boolean;
  won: boolean;
  canUndo: boolean;
  previousState: {
    grid: (Tile | null)[][];
    score: number;
    gameOver: boolean;
    won: boolean;
  } | null;
}

const GRID_SIZE = 4;
let tileIdCounter = 0;

/**
 * Genera un ID único para cada ficha
 */
function generateTileId(): string {
  return `tile-${tileIdCounter++}-${Date.now()}`;
}

/**
 * Crea una ficha nueva
 */
function createTile(value: number, row: number, col: number): Tile {
  return {
    value,
    row,
    col,
    merged: false,
    previousRow: row,
    previousCol: col,
    animationProgress: 1.0,
    id: generateTileId(),
  };
}

/**
 * Copia una ficha (preservando toda su información incluyendo previousRow/Col)
 */
function copyTile(tile: Tile): Tile {
  return {
    ...tile,
  };
}

/**
 * Copia el tablero completo
 */
function copyGrid(grid: (Tile | null)[][]): (Tile | null)[][] {
  return grid.map(row => row.map(tile => (tile ? copyTile(tile) : null)));
}

/**
 * Inicializa un nuevo juego
 */
export function initGame(): GameState {
  const grid: (Tile | null)[][] = Array(GRID_SIZE)
    .fill(null)
    .map(() => Array(GRID_SIZE).fill(null));

  const state: GameState = {
    grid,
    score: 0,
    gameOver: false,
    won: false,
    canUndo: false,
    previousState: null,
  };

  // Agregar dos fichas iniciales
  addRandomTile(state);
  addRandomTile(state);

  return state;
}

/**
 * Agrega una ficha aleatoria (2 o 4) en una celda vacía
 */
function addRandomTile(state: GameState): void {
  const emptyCells: [number, number][] = [];

  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      if (state.grid[i][j] === null) {
        emptyCells.push([i, j]);
      }
    }
  }

  if (emptyCells.length > 0) {
    const [row, col] = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    const value = Math.random() < 0.9 ? 2 : 4;
    state.grid[row][col] = createTile(value, row, col);
  }
}

/**
 * Guarda el estado actual para poder deshacerlo
 */
function saveState(state: GameState): void {
  state.previousState = {
    grid: copyGrid(state.grid),
    score: state.score,
    gameOver: state.gameOver,
    won: state.won,
  };
}

/**
 * Limpia las banderas de fusión
 */
function clearMergedFlags(grid: (Tile | null)[][]): void {
  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      if (grid[i][j]) {
        grid[i][j]!.merged = false;
      }
    }
  }
}

/**
 * Fusiona fichas adyacentes con el mismo valor
 */
function mergeTiles(tiles: Tile[], state: GameState): Tile[] {
  const result: Tile[] = [];

  for (let i = 0; i < tiles.length; i++) {
    const current = tiles[i];

    if (i < tiles.length - 1) {
      const next = tiles[i + 1];
      if (current.value === next.value && !current.merged && !next.merged) {
        current.value *= 2;
        current.merged = true;
        state.score += current.value;

        if (current.value === 2048) {
          state.won = true;
        }

        result.push(current);
        i++; // Saltar la siguiente ficha
        continue;
      }
    }
    result.push(current);
  }

  return result;
}

/**
 * Procesa una fila durante un movimiento horizontal
 */
function processRow(grid: (Tile | null)[][], row: number, left: boolean, state: GameState): boolean {
  let moved = false;
  const tiles: Tile[] = [];

  if (left) {
    for (let j = 0; j < GRID_SIZE; j++) {
      if (grid[row][j]) tiles.push(grid[row][j]!);
    }
  } else {
    for (let j = GRID_SIZE - 1; j >= 0; j--) {
      if (grid[row][j]) tiles.push(grid[row][j]!);
    }
  }

  const merged = mergeTiles(tiles, state);

  for (let j = 0; j < GRID_SIZE; j++) {
    grid[row][j] = null;
  }

  for (let i = 0; i < merged.length; i++) {
    const col = left ? i : GRID_SIZE - 1 - i;
    const tile = merged[i];
    if (tile.row !== row || tile.col !== col) {
      moved = true;
    }
    tile.row = row;
    tile.col = col;
    grid[row][col] = tile;
  }

  return moved;
}

/**
 * Procesa una columna durante un movimiento vertical
 */
function processColumn(grid: (Tile | null)[][], col: number, up: boolean, state: GameState): boolean {
  let moved = false;
  const tiles: Tile[] = [];

  if (up) {
    for (let i = 0; i < GRID_SIZE; i++) {
      if (grid[i][col]) tiles.push(grid[i][col]!);
    }
  } else {
    for (let i = GRID_SIZE - 1; i >= 0; i--) {
      if (grid[i][col]) tiles.push(grid[i][col]!);
    }
  }

  const merged = mergeTiles(tiles, state);

  for (let i = 0; i < GRID_SIZE; i++) {
    grid[i][col] = null;
  }

  for (let i = 0; i < merged.length; i++) {
    const row = up ? i : GRID_SIZE - 1 - i;
    const tile = merged[i];
    if (tile.row !== row || tile.col !== col) {
      moved = true;
    }
    tile.row = row;
    tile.col = col;
    grid[row][col] = tile;
  }

  return moved;
}

/**
 * Verifica el estado del juego (si terminó)
 */
function checkGameStatus(state: GameState): void {
  // Verificar si hay celdas vacías
  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      if (state.grid[i][j] === null) return;
    }
  }

  // Verificar si hay fusiones posibles
  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      const value = state.grid[i][j]!.value;

      if (j < GRID_SIZE - 1 && state.grid[i][j + 1]!.value === value) return;
      if (i < GRID_SIZE - 1 && state.grid[i + 1][j]!.value === value) return;
    }
  }

  state.gameOver = true;
}

/**
 * Realiza un movimiento en la dirección especificada
 */
export function move(state: GameState, direction: Direction): GameState {
  // Crear una copia del estado para no mutar el original
  const newState: GameState = {
    grid: copyGrid(state.grid),
    score: state.score,
    gameOver: state.gameOver,
    won: state.won,
    canUndo: state.canUndo,
    previousState: state.previousState,
  };

  saveState(newState);

  // Guardar posiciones previas para animaciones
  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      if (newState.grid[i][j]) {
        newState.grid[i][j]!.previousRow = i;
        newState.grid[i][j]!.previousCol = j;
      }
    }
  }

  clearMergedFlags(newState.grid);

  let moved = false;

  switch (direction) {
    case 'LEFT':
      for (let i = 0; i < GRID_SIZE; i++) {
        moved = processRow(newState.grid, i, true, newState) || moved;
      }
      break;
    case 'RIGHT':
      for (let i = 0; i < GRID_SIZE; i++) {
        moved = processRow(newState.grid, i, false, newState) || moved;
      }
      break;
    case 'UP':
      for (let j = 0; j < GRID_SIZE; j++) {
        moved = processColumn(newState.grid, j, true, newState) || moved;
      }
      break;
    case 'DOWN':
      for (let j = 0; j < GRID_SIZE; j++) {
        moved = processColumn(newState.grid, j, false, newState) || moved;
      }
      break;
  }

  if (moved) {
    // Iniciar animaciones
    for (let i = 0; i < GRID_SIZE; i++) {
      for (let j = 0; j < GRID_SIZE; j++) {
        if (newState.grid[i][j]) {
          newState.grid[i][j]!.animationProgress = 0.0;
        }
      }
    }

    addRandomTile(newState);
    checkGameStatus(newState);
    newState.canUndo = true;
  } else {
    newState.canUndo = false;
  }

  return newState;
}

/**
 * Deshace el último movimiento
 */
export function undo(state: GameState): GameState {
  if (!state.canUndo || !state.previousState) return state;

  const newGrid = copyGrid(state.previousState.grid);

  // Establecer progreso completo (sin animación)
  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      if (newGrid[i][j]) {
        newGrid[i][j]!.animationProgress = 1.0;
      }
    }
  }

  return {
    grid: newGrid,
    score: state.previousState.score,
    gameOver: state.previousState.gameOver,
    won: state.previousState.won,
    canUndo: false,
    previousState: null,
  };
}

/**
 * Reinicia el juego
 */
export function reset(): GameState {
  tileIdCounter = 0; // Resetear contador
  return initGame();
}

// constants/GameConfig.ts
export interface GameConfig {
  // Configuraciones de tiempo
  timeSettings: {
    initialTime: number; // Tiempo inicial en segundos
    timeControl: 'blitz' | 'rapid' | 'classical' | 'custom';
    increment: number; // Incremento por movimiento en segundos
  };
  
  // Configuraciones de IA
  aiSettings: {
    difficulty: number;
    thinkingTime: number; // Tiempo que "piensa" la IA antes de mover
  };
  
  // Configuraciones de apariencia
  appearance: {
    boardTheme: 'classic' | 'green' | 'blue' | 'dark' | 'wood';
    pieceSet: 'standard' | 'modern' | 'classic' | 'minimal';
    soundEnabled: boolean;
    animations: boolean;
    showLegalMoves: boolean;
    highlightLastMove: boolean;
  };
  
  // Configuraciones de juego
  gameSettings: {
    enableUndo: boolean;
    confirmResign: boolean;
    autoPromoteToQueen: boolean;
    notation: 'algebraic' | 'descriptive' | 'none';
  };
}

export const defaultConfig: GameConfig = {
  timeSettings: {
    initialTime: 300,
    timeControl: 'rapid',
    increment: 0
  },
  aiSettings: {
    difficulty: 2,
    thinkingTime: 2
  },
  appearance: {
    boardTheme: 'classic',
    pieceSet: 'standard',
    soundEnabled: true,
    animations: true,
    showLegalMoves: true,
    highlightLastMove: true
  },
  gameSettings: {
    enableUndo: true,
    confirmResign: true,
    autoPromoteToQueen: true,
    notation: 'algebraic'
  }
};
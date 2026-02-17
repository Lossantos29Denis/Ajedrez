// Mapeo de piezas de ajedrez a imágenes locales
export const ChessPieces = {
  // Piezas blancas
  'wp': require('../assets/images/chess/Ficha Peon.png'),      // Peón Blanco
  'wr': require('../assets/images/chess/Torre.png'),           // Torre Blanca
  'wn': require('../assets/images/chess/Caballo.png'),         // Caballo Blanco
  'wb': require('../assets/images/chess/Alfil.png'),           // Alfil Blanco
  'wq': require('../assets/images/chess/Reina.png'),           // Reina Blanca
  'wk': require('../assets/images/chess/Rey.png'),             // Rey Blanco
  
  // Piezas negras
  'bp': require('../assets/images/chess/Ficha PeonNegra.png'), // Peón Negro
  'br': require('../assets/images/chess/TorreNegra.png'),      // Torre Negra
  'bn': require('../assets/images/chess/CaballoNegro.png'),    // Caballo Negro
  'bb': require('../assets/images/chess/AlfilNegro.png'),      // Alfil Negro
  'bq': require('../assets/images/chess/ReinaNegra.png'),      // Reina Negra
  'bk': require('../assets/images/chess/ReyNegro.png'),        // Rey Negro
} as const;

// Nombres descriptivos de las piezas (para debugging)
export const PieceNames: { [key: string]: string } = {
  'wp': 'Peón Blanco',
  'wr': 'Torre Blanca', 
  'wn': 'Caballo Blanco',
  'wb': 'Alfil Blanco',
  'wq': 'Reina Blanca',
  'wk': 'Rey Blanco',
  'bp': 'Peón Negro',
  'br': 'Torre Negra',
  'bn': 'Caballo Negro',
  'bb': 'Alfil Negro',
  'bq': 'Reina Negra',
  'bk': 'Rey Negro',
};

// Símbolos Unicode como fallback
export const PieceSymbols: { [key: string]: string } = {
  'wp': '♙', // Peón Blanco
  'wr': '♖', // Torre Blanca
  'wn': '♘', // Caballo Blanco
  'wb': '♗', // Alfil Blanco
  'wq': '♕', // Reina Blanca
  'wk': '♔', // Rey Blanco
  'bp': '♟', // Peón Negro
  'br': '♜', // Torre Negra
  'bn': '♞', // Caballo Negro
  'bb': '♝', // Alfil Negro
  'bq': '♛', // Reina Negra
  'bk': '♚', // Rey Negro
};

// Tipos de piezas disponibles
export type PieceType = 
  | 'wp' | 'wr' | 'wn' | 'wb' | 'wq' | 'wk'  // Piezas blancas
  | 'bp' | 'br' | 'bn' | 'bb' | 'bq' | 'bk'; // Piezas negras

// Función helper para obtener imagen de pieza de forma segura
export const getPieceImage = (type: PieceType) => {
  return ChessPieces[type];
};

// Función helper para obtener nombre de pieza
export const getPieceName = (type: PieceType) => {
  return PieceNames[type] || 'Pieza Desconocida';
};

// Función helper para obtener símbolo de pieza
export const getPieceSymbol = (type: PieceType) => {
  return PieceSymbols[type] || '?';
};

// Verificar si un tipo de pieza es válido
export const isValidPieceType = (type: string): type is PieceType => {
  return type in ChessPieces;
};
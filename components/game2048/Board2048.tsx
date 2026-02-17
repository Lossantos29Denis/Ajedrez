/**
 * Componente del tablero del juego 2048
 */

import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { Tile } from '../../utils/game2048Logic';
import { Tile2048 } from './Tile2048';

const GRID_SIZE = 4;
const SCREEN_WIDTH = Dimensions.get('window').width;
const BOARD_PADDING = 20;
const BOARD_SIZE = Math.min(SCREEN_WIDTH - BOARD_PADDING * 2, 400);
const CELL_GAP = 8;
const CELL_SIZE = (BOARD_SIZE - CELL_GAP * (GRID_SIZE + 1)) / GRID_SIZE;

interface BoardProps {
  grid: (Tile | null)[][];
}

export function Board2048({ grid }: BoardProps) {
  return (
    <View style={styles.container}>
      {/* Celdas de fondo */}
      <View style={styles.board}>
        {Array.from({ length: GRID_SIZE }).map((_, row) =>
          Array.from({ length: GRID_SIZE }).map((_, col) => (
            <View
              key={`cell-${row}-${col}`}
              style={[
                styles.cell,
                {
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  top: row * (CELL_SIZE + CELL_GAP) + CELL_GAP,
                  left: col * (CELL_SIZE + CELL_GAP) + CELL_GAP,
                },
              ]}
            />
          ))
        )}
      </View>

      {/* Fichas */}
      <View style={styles.tilesContainer}>
        {grid.flat().map(
          (tile) =>
            tile && (
              <Tile2048
                key={tile.id}
                tile={tile}
                cellSize={CELL_SIZE}
              />
            )
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: BOARD_SIZE,
    height: BOARD_SIZE,
    position: 'relative',
    // Sombra principal del tablero - más pronunciada y profesional
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 20,
  },
  board: {
    width: BOARD_SIZE,
    height: BOARD_SIZE,
    backgroundColor: '#BBADA0',
    borderRadius: 12,
    position: 'relative',
    // Bordes para efecto 3D profundo
    borderBottomWidth: 6,
    borderBottomColor: 'rgba(0, 0, 0, 0.3)',
    borderRightWidth: 4,
    borderRightColor: 'rgba(0, 0, 0, 0.2)',
    borderTopWidth: 2,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(255, 255, 255, 0.08)',
  },
  cell: {
    position: 'absolute',
    backgroundColor: '#CDC1B4',
    borderRadius: 6,
    // Sombra interior para profundidad de celdas
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
    // Bordes sutiles para efecto hundido
    borderWidth: 1.5,
    borderColor: 'rgba(0, 0, 0, 0.12)',
    borderTopColor: 'rgba(0, 0, 0, 0.2)',
    borderLeftColor: 'rgba(0, 0, 0, 0.18)',
  },
  tilesContainer: {
    position: 'absolute',
    top: CELL_GAP,
    left: CELL_GAP,
    width: BOARD_SIZE - CELL_GAP * 2,
    height: BOARD_SIZE - CELL_GAP * 2,
  },
});

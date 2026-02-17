/**
 * Componente visual para una ficha del juego 2048
 */

import React from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { Tile as TileData } from '../../utils/game2048Logic';

interface TileProps {
  tile: TileData;
  cellSize: number;
}

export function Tile2048({ tile, cellSize }: TileProps) {
  const animatedValue = React.useRef(new Animated.Value(0)).current;
  const prevPositionRef = React.useRef({ row: tile.row, col: tile.col });

  React.useEffect(() => {
    // Detectar si la posición cambió
    if (prevPositionRef.current.row !== tile.row || prevPositionRef.current.col !== tile.col) {
      animatedValue.setValue(0);
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }).start();
      prevPositionRef.current = { row: tile.row, col: tile.col };
    }
  }, [tile.row, tile.col, tile.id]);

  const gap = 8;
  const translateX = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [
      tile.previousCol * (cellSize + gap) + gap,
      tile.col * (cellSize + gap) + gap
    ],
  });

  const translateY = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [
      tile.previousRow * (cellSize + gap) + gap,
      tile.row * (cellSize + gap) + gap
    ],
  });

  const scale = tile.merged 
    ? animatedValue.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [1, 1.2, 1],
      })
    : 1;

  const backgroundColor = getTileColor(tile.value);
  const textColor = tile.value <= 4 ? '#776E65' : '#F9F6F2';

  return (
    <Animated.View
      style={[
        styles.tile,
        {
          width: cellSize,
          height: cellSize,
          backgroundColor,
          transform: [{ translateX }, { translateY }, { scale }],
        },
      ]}
    >
      <Text style={[styles.tileText, { color: textColor, fontSize: getTileFontSize(tile.value, cellSize) }]}>
        {tile.value}
      </Text>
    </Animated.View>
  );
}

/**
 * Obtiene el color de fondo según el valor de la ficha
 */
function getTileColor(value: number): string {
  const colors: { [key: number]: string } = {
    2: '#EEE4DA',
    4: '#EDE0C8',
    8: '#F2B179',
    16: '#F59563',
    32: '#F67C5F',
    64: '#F65E3B',
    128: '#EDCF72',
    256: '#EDCC61',
    512: '#EDC850',
    1024: '#EDC53F',
    2048: '#EDC22E',
    4096: '#3C3A32',
    8192: '#3C3A32',
  };
  return colors[value] || '#3C3A32';
}

/**
 * Calcula el tamaño de fuente según el valor
 */
function getTileFontSize(value: number, cellSize: number): number {
  const baseSize = cellSize * 0.4;
  if (value >= 1000) return baseSize * 0.7;
  if (value >= 100) return baseSize * 0.85;
  return baseSize;
}

const styles = StyleSheet.create({
  tile: {
    position: 'absolute',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    // Sombra 3D profesional y vistosa
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 15,
    // Bordes para efecto 3D realista
    borderBottomWidth: 4,
    borderBottomColor: 'rgba(0, 0, 0, 0.25)',
    borderRightWidth: 3,
    borderRightColor: 'rgba(0, 0, 0, 0.15)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.3)',
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.2)',
  },
  tileText: {
    fontWeight: 'bold',
    // Sombra en el texto para profundidad profesional
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
});

import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import {
    ChessPieces,
    PieceNames,
    PieceSymbols,
    isValidPieceType
} from "../../constants/ChessPieces";

interface Props {
  type: string;
  size: number;
}

export default function Piece({ type, size }: Props) {
  // Verificar que el tipo de pieza sea válido
  if (!isValidPieceType(type)) {
    console.warn(`Tipo de pieza inválido: ${type}`);
    return (
      <View style={[styles.piece, { width: size, height: size }]}>
        <View style={styles.fallbackPiece}>
          <Text style={[styles.fallbackText, { fontSize: size * 0.4 }]}>
            ?
          </Text>
        </View>
      </View>
    );
  }

  const imageSource = ChessPieces[type];
  const symbol = PieceSymbols[type];
  const pieceName = PieceNames[type];

  return (
    <View style={[styles.piece, { width: size, height: size }]}>
      <Image
        source={imageSource}
        style={{ 
          width: size - 6, 
          height: size - 6,
          resizeMode: 'contain'
        }}
        onError={() => console.log(`Error cargando imagen para: ${pieceName}`)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  piece: {
    justifyContent: "center",
    alignItems: "center",
  },
  fallbackPiece: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  fallbackText: {
    fontWeight: 'bold',
    color: '#000',
  },
});
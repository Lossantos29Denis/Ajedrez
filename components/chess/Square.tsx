import React, { ReactNode } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

interface Props {
  size: number;
  isDark: boolean;
  isSelected?: boolean;
  isValidMove?: boolean;
  onPress: () => void;
  children?: ReactNode;
}

export default function Square({ 
  size, 
  isDark, 
  isSelected = false, 
  isValidMove = false, 
  onPress, 
  children 
}: Props) {
  const getBackgroundColor = () => {
    if (isSelected) return '#b58863'; // Color para casilla seleccionada
    if (isValidMove) return '#a9cf6d'; // Color para movimientos válidos
    return isDark ? "#769656" : "#eeeed2"; // Colores normales del tablero
  };

  const getBorderColor = () => {
    if (isSelected) return '#ff0000'; // Borde rojo para seleccionado
    if (isValidMove) return '#00ff00'; // Borde verde para movimientos válidos
    return 'transparent';
  };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <View
        style={[
          styles.square,
          {
            width: size,
            height: size,
            backgroundColor: getBackgroundColor(),
            borderWidth: isSelected || isValidMove ? 2 : 0,
            borderColor: getBorderColor(),
          },
        ]}
      >
        {children}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  square: {
    justifyContent: "center",
    alignItems: "center",
  },
});
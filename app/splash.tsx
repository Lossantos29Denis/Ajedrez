/**
 * SplashScreen personalizado
 * Combina la temática de Ajedrez y 2048
 */

import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useRef } from 'react';
import {
    Animated,
    Dimensions,
    SafeAreaView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;

export default function CustomSplashScreen() {
  const router = useRouter();
  
  // Animaciones
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const chessRotate = useRef(new Animated.Value(0)).current;
  const tile2048Scale = useRef(new Animated.Value(0)).current;
  const titleSlide = useRef(new Animated.Value(-100)).current;

  useEffect(() => {
    // Ocultar el splash de Expo inmediatamente
    SplashScreen.hideAsync().catch(() => {});

    // Animaciones ultra rápidas y paralelas
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(chessRotate, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(tile2048Scale, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(titleSlide, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    // Navegar rápidamente al login (reducido a 400ms total)
    const timer = setTimeout(() => {
      router.replace('/login');
    }, 400);

    return () => clearTimeout(timer);
  }, []);

  const rotateInterpolate = chessRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Fondo simple con gradiente (sin pattern costoso) */}
        <View style={styles.backgroundGradient} />

        {/* Contenido principal */}
        <View style={styles.mainContent}>
          {/* Iconos combinados */}
          <View style={styles.iconsContainer}>
            {/* Pieza de ajedrez (Rey) */}
            <Animated.View
              style={[
                styles.chessIcon,
                {
                  transform: [
                    { rotate: rotateInterpolate },
                    { scale: chessRotate },
                  ],
                },
              ]}
            >
              <Text style={styles.chessEmoji}>♔</Text>
            </Animated.View>

            {/* Separador con "X" o "&" */}
            <View style={styles.separator}>
              <Text style={styles.separatorText}>&</Text>
            </View>

            {/* Ficha 2048 */}
            <Animated.View
              style={[
                styles.tile2048,
                {
                  transform: [{ scale: tile2048Scale }],
                },
              ]}
            >
              <Text style={styles.tile2048Text}>2048</Text>
            </Animated.View>
          </View>

          {/* Título principal */}
          <Animated.View
            style={[
              styles.titleContainer,
              {
                transform: [{ translateY: titleSlide }],
              },
            ]}
          >
            <Text style={styles.title}>GAME HUB</Text>
            <Text style={styles.subtitle}>Estrategia • Lógica • Diversión</Text>
          </Animated.View>

          {/* Indicador de carga */}
          <View style={styles.loadingContainer}>
            <View style={styles.loadingBar}>
              <Animated.View
                style={[
                  styles.loadingProgress,
                  {
                    transform: [{
                      scaleX: fadeAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 1],
                      }),
                    }],
                  },
                ]}
              />
            </View>
            <Text style={styles.loadingText}>Cargando experiencia...</Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Dos juegos clásicos, un solo lugar</Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  content: {
    flex: 1,
    position: 'relative',
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0a0a0a',
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    zIndex: 1,
  },
  iconsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  chessIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#16213e',
  },
  chessEmoji: {
    fontSize: 60,
    color: '#ffffff',
  },
  separator: {
    marginHorizontal: 20,
  },
  separatorText: {
    fontSize: 40,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '300',
  },
  tile2048: {
    width: 100,
    height: 100,
    borderRadius: 12,
    backgroundColor: '#f5576c',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#f5576c',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 15,
    elevation: 10,
  },
  tile2048Text: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 4,
    textAlign: 'center',
    marginBottom: 12,
    textShadowColor: 'rgba(245, 87, 108, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    letterSpacing: 2,
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    width: '100%',
  },
  loadingBar: {
    width: 200,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 12,
  },
  loadingProgress: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f5576c',
    borderRadius: 2,
    transformOrigin: 'left',
  },
  loadingText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 1,
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1,
  },
  footerText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.4)',
    fontStyle: 'italic',
  },
});

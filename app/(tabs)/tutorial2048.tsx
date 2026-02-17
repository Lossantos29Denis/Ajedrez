/**
 * Tutorial interactivo del juego 2048
 * Guía visual paso a paso con ejemplos animados
 */

import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
    Animated,
    BackHandler,
    Dimensions,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface TutorialStep {
  id: number;
  title: string;
  description: string;
  icon: string;
  color: string;
  example?: string;
}

export default function Tutorial2048Screen() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Manejar el botón de retroceso del móvil solo cuando la pantalla esté enfocada
  useFocusEffect(
    React.useCallback(() => {
      const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
        router.replace('/(tabs)/menu2048');
        return true;
      });

      return () => backHandler.remove();
    }, [router])
  );

  const tutorialSteps: TutorialStep[] = [
    {
      id: 1,
      title: 'Objetivo del Juego',
      description: 'Combina las fichas numéricas para crear la ficha con el valor 2048. ¡Pero puedes seguir jugando para conseguir puntuaciones aún más altas!',
      icon: '🎯',
      color: '#f5576c',
      example: '2 + 2 = 4\n4 + 4 = 8\n8 + 8 = 16\n...\n1024 + 1024 = 2048',
    },
    {
      id: 2,
      title: 'Controles',
      description: 'Desliza el dedo en cualquier dirección (arriba, abajo, izquierda, derecha) para mover todas las fichas del tablero en esa dirección.',
      icon: '👆',
      color: '#4facfe',
      example: '⬅️ Izquierda\n➡️ Derecha\n⬆️ Arriba\n⬇️ Abajo',
    },
    {
      id: 3,
      title: 'Fusión de Fichas',
      description: 'Cuando dos fichas con el mismo número se tocan, se fusionan en una sola ficha con el doble de valor. Por ejemplo: 2 + 2 = 4',
      icon: '🔄',
      color: '#f093fb',
      example: 'Antes:\n[2] [2] [ ] [ ]\n\nDeslizar →\n\nDespués:\n[ ] [ ] [ ] [4]',
    },
    {
      id: 4,
      title: 'Nueva Ficha',
      description: 'Después de cada movimiento válido, aparece automáticamente una nueva ficha (2 o 4) en una posición vacía aleatoria del tablero.',
      icon: '✨',
      color: '#43e97b',
      example: 'Cada movimiento:\n1️⃣ Fichas se mueven\n2️⃣ Fusión si es posible\n3️⃣ Nueva ficha (2 o 4)',
    },
    {
      id: 5,
      title: 'Puntuación',
      description: 'Cada vez que fusionas dos fichas, ganas puntos equivalentes al valor de la nueva ficha creada. ¡Las fichas más grandes dan más puntos!',
      icon: '🏆',
      color: '#FFD700',
      example: '2 + 2 = 4 → +4 puntos\n4 + 4 = 8 → +8 puntos\n512 + 512 = 1024 → +1024 puntos',
    },
    {
      id: 6,
      title: 'Estrategia',
      description: 'Intenta mantener las fichas más grandes en una esquina. Construye hacia ella y evita llenar el tablero sin planificar.',
      icon: '🧠',
      color: '#fa709a',
      example: 'Consejos:\n✅ Mantén orden\n✅ Planifica movimientos\n✅ No te apresures\n❌ Evita movimientos aleatorios',
    },
    {
      id: 7,
      title: 'Fin del Juego',
      description: 'Ganas al crear la ficha 2048. Pierdes cuando el tablero está lleno y no puedes hacer ningún movimiento más.',
      icon: '🎮',
      color: '#ff6b6b',
      example: '✅ Victoria: Ficha 2048\n\n❌ Derrota: Tablero lleno\nsin movimientos posibles',
    },
  ];

  const handleNext = () => {
    if (currentStep < tutorialSteps.length - 1) {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
      setCurrentStep(currentStep - 1);
    }
  };

  const step = tutorialSteps[currentStep];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(tabs)/menu2048')} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>📖 Tutorial 2048</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Progress Indicator */}
        <View style={styles.progressContainer}>
          {tutorialSteps.map((_, index) => (
            <View
              key={index}
              style={[
                styles.progressDot,
                index === currentStep && styles.progressDotActive,
                index < currentStep && styles.progressDotCompleted,
              ]}
            />
          ))}
        </View>

        {/* Step Counter */}
        <Text style={styles.stepCounter}>
          Paso {currentStep + 1} de {tutorialSteps.length}
        </Text>

        {/* Main Content Card */}
        <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
          <View style={[styles.iconContainer, { backgroundColor: step.color }]}>
            <Text style={styles.icon}>{step.icon}</Text>
          </View>

          <Text style={styles.title}>{step.title}</Text>
          <Text style={styles.description}>{step.description}</Text>

          {step.example && (
            <View style={styles.exampleContainer}>
              <Text style={styles.exampleTitle}>Ejemplo:</Text>
              <Text style={styles.exampleText}>{step.example}</Text>
            </View>
          )}
        </Animated.View>

        {/* Navigation Buttons */}
        <View style={styles.navigationContainer}>
          <TouchableOpacity
            onPress={handlePrevious}
            disabled={currentStep === 0}
            style={[styles.navButton, styles.prevButton, currentStep === 0 && styles.navButtonDisabled]}
          >
            <Text style={[styles.navButtonText, currentStep === 0 && styles.navButtonTextDisabled]}>
              ← Anterior
            </Text>
          </TouchableOpacity>

          {currentStep === tutorialSteps.length - 1 ? (
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/game2048')}
              style={[styles.navButton, styles.playButton]}
            >
              <Text style={styles.playButtonText}>¡Jugar Ahora! 🎮</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handleNext} style={[styles.navButton, styles.nextButton]}>
              <Text style={styles.navButtonText}>Siguiente →</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Quick Tips */}
        <View style={styles.tipsContainer}>
          <Text style={styles.tipsTitle}>💡 Consejo Rápido</Text>
          <Text style={styles.tipsText}>
            Desliza en cualquier momento para volver al menú y revisar los pasos del tutorial.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    padding: 20,
    paddingTop: 40,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 2,
    borderBottomColor: '#f5576c',
  },
  backButton: {
    marginBottom: 10,
  },
  backButtonText: {
    color: '#f5576c',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  content: {
    padding: 20,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  progressDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#333',
    marginHorizontal: 5,
  },
  progressDotActive: {
    backgroundColor: '#f5576c',
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  progressDotCompleted: {
    backgroundColor: '#43e97b',
  },
  stepCounter: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 30,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#333',
    alignItems: 'center',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  icon: {
    fontSize: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#ccc',
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 20,
  },
  exampleContainer: {
    backgroundColor: '#0a0a0a',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    borderWidth: 1,
    borderColor: '#333',
  },
  exampleTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#f5576c',
    marginBottom: 10,
  },
  exampleText: {
    fontSize: 14,
    color: '#fff',
    lineHeight: 22,
    fontFamily: 'monospace',
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 10,
  },
  navButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prevButton: {
    backgroundColor: '#333',
  },
  nextButton: {
    backgroundColor: '#f5576c',
  },
  playButton: {
    backgroundColor: '#43e97b',
  },
  navButtonDisabled: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
  },
  navButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  navButtonTextDisabled: {
    color: '#555',
  },
  playButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  tipsContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 10,
  },
  tipsText: {
    fontSize: 14,
    color: '#ccc',
    lineHeight: 20,
  },
});

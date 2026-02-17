import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import {
    Alert,
    BackHandler,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { getMostRecentAIGame } from '../../hooks/useGameState';

interface DifficultyOption {
  id: number;
  name: string;
  description: string;
  level: number;
  color: string;
  icon: string;
}

export default function AIDifficultyScreen() {
  const router = useRouter();

  // Manejar el botón de retroceso del hardware solo cuando la pantalla esté enfocada
  useFocusEffect(
    React.useCallback(() => {
      const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
        router.replace('/(tabs)/menu');
        return true;
      });

      return () => backHandler.remove();
    }, [router])
  );

  const difficultyOptions: DifficultyOption[] = [
    {
      id: 1,
      name: 'Fácil',
      description: 'Ideal para principiantes',
      level: 1,
      color: '#4CAF50',
      icon: '🌱'
    },
    {
      id: 2,
      name: 'Medio',
      description: 'Un desafío equilibrado',
      level: 2,
      color: '#FF9800',
      icon: '⚔️'
    },
    {
      id: 3,
      name: 'Difícil',
      description: 'Para jugadores experimentados',
      level: 3,
      color: '#F44336',
      icon: '🔥'
    },
    {
      id: 4,
      name: 'Experto',
      description: 'Prepárate para sufrir',
      level: 4,
      color: '#9C27B0',
      icon: '🧠'
    }
  ];

  const handleDifficultySelect = (difficulty: DifficultyOption) => {
    console.log(`Iniciando juego vs IA - Dificultad: ${difficulty.name}`);

    // Comprobar si hay una partida guardada en esa dificultad
    const { hasSavedGame } = require('../../hooks/useGameState');
    if (hasSavedGame('ai', difficulty.level)) {
      Alert.alert(
        'Partida AI guardada',
        `Se encontró una partida en dificultad ${difficulty.name}. ¿Quieres continuarla o empezar una nueva?`,
        [
          { text: 'Continuar', onPress: () => {
            router.push({ pathname: '/(tabs)/game', params: { vsAI: 'true', difficulty: difficulty.level.toString(), skipPrompt: 'true' } });
          }},
          { text: 'Nueva', style: 'destructive', onPress: () => {
            router.push({ pathname: '/(tabs)/game', params: { vsAI: 'true', difficulty: difficulty.level.toString(), newGame: 'true', difficultyName: difficulty.name } });
          }}
        ],
        { cancelable: true }
      );
      return;
    }

    // Navegar al juego pasando la dificultad como parámetro
    // Forzamos newGame=true para asegurarnos de iniciar una partida limpia
    router.push({
      pathname: '/(tabs)/game',
      params: { 
        vsAI: 'true',
        difficulty: difficulty.level.toString(),
        difficultyName: difficulty.name,
        newGame: 'true'
      }
    });
  };

  const handleBack = () => {
    router.replace('/(tabs)/menu');
  };

  useEffect(() => {
    // Buscar la partida AI más reciente solo en el montaje
    const recent = getMostRecentAIGame();
    if (recent) {
      const difficulty = recent.aiDifficulty ?? undefined;
      Alert.alert(
        'Partida guardada encontrada',
        difficulty ? `Se encontró una partida vs IA en dificultad ${difficulty}. ¿Quieres continuarla?` : 'Se encontró una partida vs IA guardada. ¿Quieres continuarla?',
        [
          { text: 'No, elegir dificultad', style: 'cancel' },
          { text: 'Sí, continuar', onPress: () => {
            // Navegar al juego usando la dificultad encontrada (si la hay)
            router.push({
              pathname: '/(tabs)/game',
              params: { vsAI: 'true', difficulty: difficulty ? difficulty.toString() : '2', skipPrompt: 'true' }
            });
          } }
        ],
        { cancelable: true }
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Text style={styles.backButtonText}>↩</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Dificultad IA</Text>
        <Text style={styles.headerSubtitle}>Elige la dificultad de la IA</Text>
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.content}>
          {difficultyOptions.map((opt) => (
            <TouchableOpacity key={opt.id} style={[styles.difficultyCard, { backgroundColor: opt.color }]} onPress={() => handleDifficultySelect(opt)}>
              <View style={styles.cardContent}>
                <View style={styles.iconContainer}>
                  <Text style={styles.cardIcon}>{opt.icon}</Text>
                </View>
                <View style={styles.textContainer}>
                  <Text style={styles.cardTitle}>{opt.name}</Text>
                  <Text style={styles.cardDescription}>{opt.description}</Text>
                </View>
                <View style={styles.arrowContainer}>
                  <Text style={styles.arrow}>♘</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          La IA jugará con las piezas negras. Tú juegas con blancas.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  header: {
    backgroundColor: 'rgba(13, 27, 42, 0.9)',
    padding: 25,
    paddingTop: 60,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
  },
  backButton: {
    position: 'absolute',
    left: 20,
    top: 60,
    padding: 10,
  },
  backButtonText: {
    fontSize: 24,
    color: Colors.accent,
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.accent,
    marginBottom: 5,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: Colors.text.secondary,
    fontStyle: 'italic',
  },
  container: {
    flex: 1,
    padding: 20,
  },
  content: {
    paddingBottom: 20,
  },
  difficultyCard: {
    borderRadius: 15,
    marginBottom: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  cardIcon: {
    fontSize: 24,
  },
  textContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  arrowContainer: {
    marginLeft: 10,
  },
  arrow: {
    fontSize: 20,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  infoContainer: {
    padding: 20,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  infoText: {
    color: Colors.text.secondary,
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
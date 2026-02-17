/**
 * Menú de selección de juegos (sin autenticación)
 * Permite elegir entre Ajedrez y 2048
 */

import { useRouter } from 'expo-router';
import React from 'react';
import {
  Dimensions,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MenuCard from '../components/MenuCard';

interface Game {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  route: string;
  difficulty: string;
  bgColor: string;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_WIDTH = SCREEN_WIDTH * 0.85;

export default function GameSelectionScreen() {
  const router = useRouter();

  React.useEffect(() => {
    console.log('[game-selection.tsx] Mounted GameSelectionScreen');
  }, []);

  const games: Game[] = [
    {
      id: 'chess',
      title: 'Ajedrez',
      subtitle: 'El Juego de Reyes',
      description: 'Estrategia, táctica y pensamiento profundo',
      icon: '♟️',
      route: '/(tabs)/menu',
      difficulty: 'Estratégico',
      bgColor: '#16213e',
    },
    {
      id: '2048',
      title: '2048',
      subtitle: 'Puzzle Adictivo',
      description: 'Combina fichas y alcanza el 2048',
      icon: '🎯',
      route: '/(tabs)/menu2048',
      difficulty: 'Casual',
      bgColor: '#f5576c',
    },
  ];

  const handleGameSelect = (game: Game) => {
    router.push(game.route as any);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a0a" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>🎮 Game Hub</Text>
          <Text style={styles.headerSubtitle}>Selecciona tu juego favorito</Text>
        </View>
        
        {/* Botón de configuración */}
        <TouchableOpacity 
          style={styles.settingsButton}
          onPress={() => router.push('hub-settings' as any)}
        >
          <Text style={styles.settingsIcon}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {/* Game Cards */}
      <View style={styles.cardsContainer}>
        {games.map((game, index) => (
          <View key={game.id} style={[styles.cardWrapper, { marginTop: index === 0 ? 0 : 20 }]}> 
            <MenuCard
              icon={game.icon}
              title={game.title}
              description={game.subtitle}
              color={game.bgColor}
              onPress={() => handleGameSelect(game)}
              arrow={'→'}
            />
          </View>
        ))}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Desarrollado con ❤️ y Expo</Text>
        <Text style={styles.footerSubtext}>Versión 1.0.0</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    letterSpacing: 1,
  },
  settingsButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  settingsIcon: {
    fontSize: 24,
  },
  cardsContainer: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 30,
  },
  cardWrapper: {
    width: CARD_WIDTH,
  },
  card: {
    borderRadius: 20,
    padding: 24,
    minHeight: 180,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.44,
    shadowRadius: 10.32,
    elevation: 16,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  gameIcon: {
    fontSize: 32,
  },
  gameInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  gameTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginRight: 12,
  },
  difficultyBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    fontSize: 11,
    color: '#ffffff',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  gameSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
    marginBottom: 8,
  },
  gameDescription: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 18,
  },
  arrowContainer: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowIcon: {
    fontSize: 24,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -40,
    left: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  footer: {
    paddingVertical: 20,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  footerText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.3)',
  },
});

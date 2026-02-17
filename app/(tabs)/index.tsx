/**
 * Menú de selección de juegos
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

interface Game {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  gradient: string[];
  route: string;
  difficulty: string;
  bgColor: string;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_WIDTH = SCREEN_WIDTH * 0.85;

export default function GamesMenuScreen() {
  const router = useRouter();

  const games: Game[] = [
    {
      id: 'chess',
      title: 'Ajedrez',
      subtitle: 'El Juego de Reyes',
      description: 'Estrategia, táctica y pensamiento profundo',
      icon: '♟️',
      gradient: ['#1a1a2e', '#16213e', '#0f3460'],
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
      gradient: ['#f093fb', '#f5576c', '#4facfe'],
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
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>🎮 Game Hub</Text>
          <Text style={styles.headerSubtitle}>Selecciona tu juego favorito</Text>
        </View>
      </View>

      {/* Game Cards */}
      <View style={styles.cardsContainer}>
        {games.map((game, index) => (
          <TouchableOpacity
            key={game.id}
            activeOpacity={0.9}
            onPress={() => handleGameSelect(game)}
            style={[styles.cardWrapper, { marginTop: index === 0 ? 0 : 20 }]}
          >
            <View style={[styles.card, { backgroundColor: game.bgColor }]}>
              {/* Icon Circle */}
              <View style={styles.iconCircle}>
                <Text style={styles.gameIcon}>{game.icon}</Text>
              </View>

              {/* Game Info */}
              <View style={styles.gameInfo}>
                <View style={styles.titleRow}>
                  <Text style={styles.gameTitle}>{game.title}</Text>
                  <View style={styles.difficultyBadge}>
                    <Text style={styles.difficultyText}>{game.difficulty}</Text>
                  </View>
                </View>
                
                <Text style={styles.gameSubtitle}>{game.subtitle}</Text>
                <Text style={styles.gameDescription}>{game.description}</Text>

                {/* Play Button */}
                <View style={styles.playButton}>
                  <Text style={styles.playButtonText}>Jugar Ahora</Text>
                  <Text style={styles.playButtonIcon}>▶</Text>
                </View>
              </View>

              {/* Decorative Elements */}
              <View style={styles.decorativeCircle1} />
              <View style={styles.decorativeCircle2} />
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Footer Stats */}
      <View style={styles.footer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>2</Text>
          <Text style={styles.statLabel}>Juegos</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>∞</Text>
          <Text style={styles.statLabel}>Diversión</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>★</Text>
          <Text style={styles.statLabel}>Premium</Text>
        </View>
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
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
    backgroundColor: '#151515',
    borderBottomWidth: 1,
    borderBottomColor: '#ffffff15',
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#ffffff80',
    fontWeight: '500',
  },
  cardsContainer: {
    flex: 1,
    paddingHorizontal: (SCREEN_WIDTH - CARD_WIDTH) / 2,
    paddingTop: 40,
    paddingBottom: 20,
  },
  cardWrapper: {
    width: CARD_WIDTH,
  },
  card: {
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
    padding: 24,
    minHeight: 220,
    position: 'relative',
  },
  iconCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  gameIcon: {
    fontSize: 36,
  },
  gameInfo: {
    position: 'relative',
    zIndex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  gameTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  difficultyBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  gameSubtitle: {
    fontSize: 16,
    color: '#ffffffd0',
    fontWeight: '600',
    marginBottom: 8,
  },
  gameDescription: {
    fontSize: 13,
    color: '#ffffffb0',
    marginBottom: 20,
    lineHeight: 18,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  playButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginRight: 8,
  },
  playButtonIcon: {
    fontSize: 14,
    color: '#1a1a1a',
  },
  decorativeCircle1: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: -40,
    right: -40,
  },
  decorativeCircle2: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    bottom: -30,
    left: -30,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 40,
    backgroundColor: '#151515',
    borderTopWidth: 1,
    borderTopColor: '#ffffff15',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#ffffff70',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: '#ffffff15',
  },
});
/**
 * Pantalla de Matchmaking para Ajedrez Multijugador
 */

import { useAuth } from '@/contexts/AuthContext';
import { MatchFoundData, multiplayerService, ServerStats } from '@/services/multiplayerService';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function MultiplayerScreen() {
  const router = useRouter();
  const { user } = useAuth();
  
  const [searching, setSearching] = useState(false);
  const [connecting, setConnecting] = useState(true);
  const [connected, setConnected] = useState(false);
  const [searchTime, setSearchTime] = useState(0);
  const [serverStats, setServerStats] = useState<ServerStats>({
    connectedPlayers: 0,
    playersInQueue: 0,
    activeGames: 0,
  });

  useEffect(() => {
    // Conectar al servidor
    connectToServer();

    // Cleanup
    return () => {
      if (searching) {
        multiplayerService.cancelMatchmaking();
      }
    };
  }, []);

  useEffect(() => {
    // Timer para mostrar tiempo de búsqueda
    let interval: ReturnType<typeof setInterval> | undefined;
    
    if (searching) {
      interval = setInterval(() => {
        setSearchTime(prev => prev + 1);
      }, 1000);
    } else {
      setSearchTime(0);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [searching]);

  const connectToServer = async () => {
    setConnecting(true);
    
    try {
      const success = await multiplayerService.connect();
      
      if (success) {
        setConnected(true);
        setupEventListeners();
      } else {
        Alert.alert(
          'Error de Conexión',
          'No se pudo conectar al servidor de multijugador. Verifica tu conexión a internet.',
          [{ text: 'Volver', onPress: () => router.back() }]
        );
      }
    } catch (error) {
      console.error('[Multiplayer] Connection error:', error);
      Alert.alert(
        'Error de Conexión',
        'No se pudo conectar al servidor de multijugador.',
        [{ text: 'Volver', onPress: () => router.back() }]
      );
    } finally {
      setConnecting(false);
    }
  };

  const setupEventListeners = () => {
    console.log('[Multiplayer] Setting up event listeners...');
    
    // Cuando se encuentra una partida
    multiplayerService.on('match_found', (data: MatchFoundData) => {
      console.log('[Multiplayer] ✅ Match found event received!');
      console.log('[Multiplayer] Match data:', JSON.stringify(data, null, 2));
      setSearching(false);
      
      // Navegar a la pantalla de juego con datos del match
      console.log('[Multiplayer] Navigating to game screen...');
      router.push({
        pathname: '/(tabs)/game',
        params: {
          mode: 'multiplayer',
          gameId: data.gameId,
          opponentId: data.opponentId,
          opponentUsername: data.opponentUsername,
          opponentRating: data.opponentRating.toString(),
          playerColor: data.yourColor,
        },
      });
    });

    // Estadísticas del servidor
    multiplayerService.on('server_stats', (data: ServerStats) => {
      console.log('[Multiplayer] Server stats updated:', data);
      setServerStats(data);
    });

    // Error
    multiplayerService.on('error', (error: { message: string }) => {
      Alert.alert('Error', error.message);
      setSearching(false);
    });

    // Desconexión
    multiplayerService.on('disconnected', () => {
      setConnected(false);
      setSearching(false);
      Alert.alert(
        'Desconectado',
        'Se perdió la conexión con el servidor.',
        [{ text: 'Reconectar', onPress: connectToServer }]
      );
    });
  };

  const handleStartSearch = () => {
    console.log('[Multiplayer] Starting matchmaking search...');
    console.log('[Multiplayer] Connected:', connected);
    console.log('[Multiplayer] User:', user?.username);
    
    if (!connected) {
      Alert.alert('Error', 'No estás conectado al servidor');
      return;
    }

    setSearching(true);
    console.log('[Multiplayer] Calling joinMatchmaking...');
    multiplayerService.joinMatchmaking();
  };

  const handleCancelSearch = () => {
    multiplayerService.cancelMatchmaking();
    setSearching(false);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Pantalla de conexión
  if (connecting) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4A90E2" />
        <Text style={styles.connectingText}>Conectando al servidor...</Text>
      </View>
    );
  }

  // Pantalla principal
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          disabled={searching}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Multijugador</Text>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => router.replace('/(tabs)/menu')}
          disabled={searching}
        >
          <Ionicons name="home" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Información del jugador */}
        <View style={styles.playerInfo}>
        <Text style={styles.playerName}>{user?.username || 'Jugador'}</Text>
        <Text style={styles.playerRating}>Rating: {user?.rating || 1200}</Text>
        
        {/* Estado de conexión */}
        <View style={styles.connectionStatus}>
          <View style={[styles.statusDot, connected ? styles.statusConnected : styles.statusDisconnected]} />
          <Text style={styles.statusText}>
            {connected ? 'Conectado' : 'Desconectado'}
          </Text>
        </View>
      </View>

      {/* Estadísticas del servidor */}
      {connected && (
        <View style={styles.serverStats}>
          <View style={styles.statCard}>
            <Ionicons name="people" size={24} color="#4A90E2" />
            <Text style={styles.statValue}>{serverStats.connectedPlayers}</Text>
            <Text style={styles.statLabel}>En línea</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="search" size={24} color="#FFA726" />
            <Text style={styles.statValue}>{serverStats.playersInQueue}</Text>
            <Text style={styles.statLabel}>Buscando</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="game-controller" size={24} color="#66BB6A" />
            <Text style={styles.statValue}>{serverStats.activeGames}</Text>
            <Text style={styles.statLabel}>Partidas</Text>
          </View>
        </View>
      )}

      {/* Área de búsqueda */}
      <View style={styles.searchArea}>
        {searching ? (
          <>
            <ActivityIndicator size="large" color="#4A90E2" />
            <Text style={styles.searchingText}>Buscando oponente...</Text>
            <Text style={styles.searchTime}>{formatTime(searchTime)}</Text>
            
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelSearch}
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Ionicons name="people" size={80} color="#4A90E2" />
            <Text style={styles.readyText}>Listo para jugar</Text>
            <Text style={styles.instructionText}>
              Presiona el botón para buscar un oponente
            </Text>
            
            <TouchableOpacity
              style={[styles.playButton, !connected && styles.playButtonDisabled]}
              onPress={handleStartSearch}
              disabled={!connected}
            >
              <Ionicons name="play" size={24} color="#fff" />
              <Text style={styles.playButtonText}>Buscar Partida</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Info adicional */}
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>💡 Información</Text>
        <Text style={styles.infoText}>
          • Se te emparejará con un jugador de rating similar{'\n'}
          • El color se asigna aleatoriamente{'\n'}
          • Cada jugador tiene 10 minutos de tiempo{'\n'}
          • Desconexión = derrota automática
        </Text>
      </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#16213e',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  menuButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  connectingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#fff',
  },
  playerInfo: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  playerName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  playerRating: {
    fontSize: 18,
    color: '#aaa',
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#16213e',
    borderRadius: 20,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusConnected: {
    backgroundColor: '#4ade80',
  },
  statusDisconnected: {
    backgroundColor: '#f87171',
  },
  statusText: {
    fontSize: 14,
    color: '#fff',
  },
  serverStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#16213e',
    marginHorizontal: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  statCard: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#aaa',
    marginTop: 4,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  searchArea: {
    minHeight: 400,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 40,
  },
  searchingText: {
    marginTop: 20,
    fontSize: 20,
    color: '#fff',
    fontWeight: '600',
  },
  searchTime: {
    marginTop: 10,
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4A90E2',
  },
  cancelButton: {
    marginTop: 30,
    paddingHorizontal: 40,
    paddingVertical: 15,
    backgroundColor: '#dc2626',
    borderRadius: 30,
  },
  cancelButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  readyText: {
    marginTop: 20,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  instructionText: {
    marginTop: 10,
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
  },
  playButton: {
    marginTop: 40,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 18,
    backgroundColor: '#4A90E2',
    borderRadius: 30,
    gap: 10,
  },
  playButtonDisabled: {
    backgroundColor: '#555',
  },
  playButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  infoBox: {
    marginHorizontal: 20,
    marginBottom: 40,
    padding: 20,
    backgroundColor: '#16213e',
    borderRadius: 15,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#aaa',
    lineHeight: 22,
  },
});

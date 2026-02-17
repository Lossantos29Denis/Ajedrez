/**
 * Pantalla de Leaderboard Global del 2048
 * Muestra el ranking de jugadores por puntuación total
 */

import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    BackHandler,
    FlatList,
    RefreshControl,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import {
    getGlobalLeaderboard,
    LeaderboardEntry,
} from '../../services/leaderboard2048Api';

export default function Leaderboard2048Screen() {
  const router = useRouter();
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userRank, setUserRank] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  // Cargar leaderboard
  const loadLeaderboard = useCallback(async () => {
    try {
      setError(null);
      if (!refreshing) {
        setLoading(true);
      }
      const data = await getGlobalLeaderboard(100, 0);
      setLeaderboard(data.leaderboard);

      // Encontrar el ranking del usuario actual
      if (user) {
        const userIndex = data.leaderboard.findIndex((entry) => String(entry.id) === String(user.player_id));
        if (userIndex !== -1) {
          setUserRank(userIndex + 1);
        } else {
          setUserRank(null);
        }
      } else {
        setUserRank(null);
      }
    } catch (error) {
      console.error('Error cargando leaderboard:', error);
      setError('No se pudo cargar el ranking global.');
    } finally {
      setLoading(false);
    }
  }, [refreshing, user]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  useFocusEffect(
    React.useCallback(() => {
      loadLeaderboard();
    }, [loadLeaderboard])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadLeaderboard();
    setRefreshing(false);
  };

  const renderLeaderboardItem = ({ item, index }: { item: LeaderboardEntry; index: number }) => {
    const isCurrentUser = user && String(item.id) === String(user.player_id);
    const rank = index + 1;

    // Colores para los 3 primeros lugares
    let rankColor = '#e0e0e0';
    if (rank === 1) rankColor = '#FFD700'; // Oro
    else if (rank === 2) rankColor = '#C0C0C0'; // Plata
    else if (rank === 3) rankColor = '#CD7F32'; // Bronce

    return (
      <View style={[styles.itemContainer, isCurrentUser && styles.currentUserItem]}>
        <View style={[styles.rankBadge, { backgroundColor: rankColor }]}>
          <Text style={styles.rankText}>{rank}</Text>
        </View>

        <View style={styles.itemContent}>
          <Text style={[styles.username, isCurrentUser && styles.currentUserText]}>
            {item.username}
            {isCurrentUser && ' (Tú)'}
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Puntuación Total</Text>
              <Text style={styles.statValue}>{item.total_score.toLocaleString()}</Text>
            </View>

            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Mejor</Text>
              <Text style={styles.statValue}>{item.best_score.toLocaleString()}</Text>
            </View>

            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Mayor Ficha</Text>
              <Text style={styles.statValue}>{item.highest_tile}</Text>
            </View>
          </View>

          <View style={styles.gamesInfo}>
            <Text style={styles.gamesText}>
              {item.games_played} partidas • {item.games_won} victorias
            </Text>
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.replace('/(tabs)/menu2048')} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Volver</Text>
          </TouchableOpacity>
          <Text style={styles.title}>🏆 Leaderboard Global</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#f5576c" />
          <Text style={styles.loadingText}>Cargando ranking...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(tabs)/menu2048')} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>🏆 Leaderboard Global</Text>
      </View>

      {userRank && (
        <View style={styles.userRankCard}>
          <Text style={styles.userRankText}>
            Tu posición: #{userRank} de {leaderboard.length}
          </Text>
        </View>
      )}

      {error && (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadLeaderboard}>
            <Text style={styles.retryText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={leaderboard}
        renderItem={renderLeaderboardItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#f5576c" />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {error ? 'No se pudo cargar el ranking.' : 'No hay datos disponibles'}
            </Text>
          </View>
        }
      />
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
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  userRankCard: {
    backgroundColor: '#f5576c',
    padding: 15,
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  userRankText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 10,
  },
  listContent: {
    padding: 20,
  },
  itemContainer: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#333',
  },
  currentUserItem: {
    borderColor: '#f5576c',
    backgroundColor: '#2a1a1a',
  },
  rankBadge: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  rankText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  itemContent: {
    flex: 1,
  },
  username: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  currentUserText: {
    color: '#f5576c',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statItem: {
    flex: 1,
  },
  statLabel: {
    color: '#888',
    fontSize: 11,
    marginBottom: 2,
  },
  statValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  gamesInfo: {
    borderTopWidth: 1,
    borderTopColor: '#333',
    paddingTop: 8,
  },
  gamesText: {
    color: '#888',
    fontSize: 12,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
  },
  errorCard: {
    backgroundColor: '#2a1a1a',
    marginHorizontal: 20,
    marginBottom: 10,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f5576c',
  },
  errorText: {
    color: '#fff',
    marginBottom: 8,
    fontSize: 13,
  },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#f5576c',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryText: {
    color: '#0a0a0a',
    fontWeight: '700',
  },
});

/**
 * Pantalla de Estadísticas del 2048
 * Muestra el progreso, récords e historial de partidas
 */

import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    BackHandler,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useGame2048Stats } from '../../hooks/useGame2048Stats';
import { syncPendingGame2048Matches } from '../../services/game2048Storage';

export default function Stats2048Screen() {
  const router = useRouter();
  const { user } = useAuth();
  const { stats, matches, loading, refreshStats } = useGame2048Stats();
  const [refreshing, setRefreshing] = React.useState(false);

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

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshStats();
    // Si el usuario está autenticado, intentar sincronizar partidas pendientes con el servidor
    try {
      if (user?.player_id) {
        await syncPendingGame2048Matches(user.player_id);
      }
    } catch (err) {
      console.warn('[Stats2048] Error sincronizando partidas pendientes:', err);
    }
    setRefreshing(false);
  };

  if (loading && !stats) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#f5576c" />
          <Text style={styles.loadingText}>Cargando estadísticas...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const winRate = stats && stats.totalGames > 0
    ? Math.round((stats.wins / stats.totalGames) * 100)
    : 0;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📊 Estadísticas 2048</Text>
        {user && <Text style={styles.username}>👤 {user.username}</Text>}
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#f5576c" />
        }
      >
        {!stats || stats.totalGames === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🎮</Text>
            <Text style={styles.emptyText}>No hay estadísticas aún</Text>
            <Text style={styles.emptySubtext}>¡Juega tu primera partida!</Text>
          </View>
        ) : (
          <>
            {/* Record Principal */}
            <View style={styles.recordCard}>
              <Text style={styles.recordLabel}>🏆 RÉCORD PERSONAL</Text>
              <Text style={styles.recordValue}>{stats.highScore}</Text>
              <Text style={styles.recordSubtext}>Mejor Puntuación</Text>
            </View>

            {/* Resumen General */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>📈 Resumen General</Text>
              <View style={styles.statsGrid}>
                <StatItem label="Partidas" value={stats.totalGames.toString()} icon="🎯" />
                <StatItem label="Victorias" value={stats.wins.toString()} icon="🏆" color="#4CAF50" />
                <StatItem label="% Victoria" value={`${winRate}%`} icon="📊" color="#2196F3" />
                <StatItem
                  label="Mejor Ficha"
                  value={stats.bestTile.toString()}
                  icon="🔢"
                  color="#FF9800"
                />
              </View>
            </View>

            {/* Promedios */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>📊 Promedios</Text>
              <View style={styles.averageContainer}>
                <AverageItem label="Puntuación Media" value={stats.averageScore} />
                <AverageItem label="Movimientos Medios" value={stats.averageMoves} />
                {stats.fastestWin && (
                  <AverageItem label="Victoria Más Rápida" value={`${stats.fastestWin} movs`} />
                )}
              </View>
            </View>

            {/* Logros */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>🏅 Logros</Text>
              <View style={styles.achievementsContainer}>
                <Achievement
                  icon="🎯"
                  title="Primer Juego"
                  unlocked={stats.totalGames >= 1}
                  description="Completa tu primera partida"
                />
                <Achievement
                  icon="🔥"
                  title="Jugador Activo"
                  unlocked={stats.totalGames >= 10}
                  description="Juega 10 partidas"
                />
                <Achievement
                  icon="🏆"
                  title="Primera Victoria"
                  unlocked={stats.wins >= 1}
                  description="Alcanza el 2048"
                />
                <Achievement
                  icon="💯"
                  title="Experto"
                  unlocked={stats.highScore >= 10000}
                  description="Supera 10,000 puntos"
                />
                <Achievement
                  icon="🚀"
                  title="Leyenda"
                  unlocked={stats.bestTile >= 4096}
                  description="Alcanza la ficha 4096"
                />
                <Achievement
                  icon="🎓"
                  title="Maestro"
                  unlocked={winRate >= 50}
                  description="50% de victorias"
                />
              </View>
            </View>

            {/* Historial Reciente */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>📜 Historial Reciente</Text>
              {matches.length === 0 ? (
                <Text style={styles.noMatchesText}>No hay partidas registradas</Text>
              ) : (
                matches.slice(0, 10).map((match, index) => (
                  <MatchHistoryItem key={match.matchId || index} match={match} />
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ===== COMPONENTES =====

function StatItem({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: string;
  color?: string;
}) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={[styles.statValue, color && { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function AverageItem({ label, value }: { label: string; value: number | string }) {
  return (
    <View style={styles.averageItem}>
      <Text style={styles.averageLabel}>{label}</Text>
      <Text style={styles.averageValue}>{value}</Text>
    </View>
  );
}

function Achievement({
  icon,
  title,
  description,
  unlocked,
}: {
  icon: string;
  title: string;
  description: string;
  unlocked: boolean;
}) {
  return (
    <View style={[styles.achievementItem, !unlocked && styles.achievementLocked]}>
      <Text style={[styles.achievementIcon, !unlocked && styles.achievementIconLocked]}>
        {unlocked ? icon : '🔒'}
      </Text>
      <View style={styles.achievementText}>
        <Text style={[styles.achievementTitle, !unlocked && styles.achievementTitleLocked]}>
          {title}
        </Text>
        <Text style={[styles.achievementDescription, !unlocked && styles.achievementDescriptionLocked]}>
          {description}
        </Text>
      </View>
      {unlocked && <Text style={styles.achievementCheck}>✓</Text>}
    </View>
  );
}

function MatchHistoryItem({ match }: { match: any }) {
  const date = new Date(match.endTime);
  const resultColor = match.won ? '#4CAF50' : '#FF9800';
  const resultIcon = match.won ? '🏆' : '🎯';
  const resultText = match.won ? 'Victoria' : 'Terminado';

  return (
    <View style={styles.matchItem}>
      <View style={[styles.matchResultBadge, { backgroundColor: resultColor }]}>
        <Text style={styles.matchResultIcon}>{resultIcon}</Text>
      </View>
      <View style={styles.matchDetails}>
        <Text style={styles.matchResult}>{resultText}</Text>
        <Text style={styles.matchInfo}>
          {date.toLocaleDateString()} • {match.moves} movimientos
        </Text>
      </View>
      <View style={styles.matchScore}>
        <Text style={styles.matchScoreValue}>{match.score}</Text>
        <Text style={styles.matchScoreLabel}>puntos</Text>
      </View>
    </View>
  );
}

// ===== ESTILOS =====

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    backgroundColor: '#151515',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 2,
    borderBottomColor: '#f5576c',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#f5576c',
    marginBottom: 4,
  },
  username: {
    fontSize: 14,
    color: '#ffffff80',
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#ffffff80',
    marginTop: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ffffff70',
  },
  recordCard: {
    backgroundColor: '#f5576c',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  recordLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 1,
    marginBottom: 12,
  },
  recordValue: {
    fontSize: 56,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  recordSubtext: {
    fontSize: 14,
    color: '#ffffffd0',
  },
  card: {
    backgroundColor: '#151515',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#ffffff15',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 28,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#f5576c',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#ffffff70',
  },
  averageContainer: {
    gap: 12,
  },
  averageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  averageLabel: {
    fontSize: 14,
    color: '#ffffff80',
  },
  averageValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f5576c',
  },
  achievementsContainer: {
    gap: 12,
  },
  achievementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
  },
  achievementLocked: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  achievementIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  achievementIconLocked: {
    opacity: 0.3,
  },
  achievementText: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  achievementTitleLocked: {
    color: '#ffffff50',
  },
  achievementDescription: {
    fontSize: 12,
    color: '#ffffff80',
  },
  achievementDescriptionLocked: {
    color: '#ffffff40',
  },
  achievementCheck: {
    fontSize: 20,
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  matchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  matchResultBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  matchResultIcon: {
    fontSize: 20,
  },
  matchDetails: {
    flex: 1,
  },
  matchResult: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '500',
  },
  matchInfo: {
    fontSize: 12,
    color: '#ffffff70',
    marginTop: 2,
  },
  matchScore: {
    alignItems: 'flex-end',
  },
  matchScoreValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#f5576c',
  },
  matchScoreLabel: {
    fontSize: 11,
    color: '#ffffff70',
  },
  noMatchesText: {
    fontSize: 14,
    color: '#ffffff70',
    textAlign: 'center',
    paddingVertical: 20,
    fontStyle: 'italic',
  },
});

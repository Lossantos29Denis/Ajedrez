/**
 * Pantalla de Estadísticas
 * Vista con pestañas: Local (jugador) y Global (ranking mundial)
 * Gráficos, métricas, historial de partidas
 */

import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';
import { useStats } from '../../hooks/useStats';
import { LeaderboardEntry, PlayerStats } from '../../types/stats';

type TabType = 'local' | 'global';

export default function StatsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('local');
  const [refreshing, setRefreshing] = useState(false);

  // Obtener el usuario autenticado
  const { user } = useAuth();
  const playerId = user?.player_id || 'local-player-1';
  
  const {
    playerStats,
    matchHistory,
    leaderboard,
    loading,
    syncing,
    error,
    loadLeaderboard,
    refreshStats,
    syncWithServer,
  } = useStats(playerId);

  // Cargar leaderboard al cambiar a pestaña global (SIEMPRE recargar para tener datos frescos)
  useEffect(() => {
    if (activeTab === 'global') {
      console.log('[StatsScreen] Loading fresh leaderboard from database...');
      loadLeaderboard('all-time');
    }
  }, [activeTab, loadLeaderboard]);

  const handleRefresh = async () => {
    setRefreshing(true);
    if (activeTab === 'local') {
      // Primero recargar stats locales
      await refreshStats();
      // Pequeño delay para asegurar que el estado se actualice
      await new Promise(resolve => setTimeout(resolve, 100));
      // Luego sincronizar con el servidor
      await syncWithServer();
      // Después de sincronizar, recargar el leaderboard para reflejar cambios
      await loadLeaderboard('all-time');
    } else {
      // Forzar recarga desde la base de datos
      await loadLeaderboard('all-time');
    }
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header con botón de regreso */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => router.replace('/(tabs)/menu')} 
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>← Menú</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>📊 Estadísticas</Text>
          {user && <Text style={styles.username}>👤 {user.username}</Text>}
          {playerStats?.rating && (
            <Text style={styles.userRating}>⭐ Rating: {playerStats.rating}</Text>
          )}
        </View>
        {syncing && (
          <View style={styles.syncIndicator}>
            <ActivityIndicator size="small" color={Colors.accent} />
            <Text style={styles.syncText}>Sincronizando...</Text>
          </View>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'local' && styles.tabActive]}
          onPress={() => setActiveTab('local')}
        >
          <Text style={[styles.tabText, activeTab === 'local' && styles.tabTextActive]}>
            👤 Mis Estadísticas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'global' && styles.tabActive]}
          onPress={() => setActiveTab('global')}
        >
          <Text style={[styles.tabText, activeTab === 'global' && styles.tabTextActive]}>
            🌍 Ranking Global
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.accent} />
        }
      >
        {loading && !playerStats ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.accent} />
            <Text style={styles.loadingText}>Cargando estadísticas...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : activeTab === 'local' ? (
          <LocalStatsTab stats={playerStats} matches={matchHistory} />
        ) : (
          <GlobalStatsTab leaderboard={leaderboard} myRank={leaderboard?.myRank} loading={loading} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ============================================
// LOCAL STATS TAB
// ============================================

interface LocalStatsTabProps {
  stats: PlayerStats | null;
  matches: any[];
}

function LocalStatsTab({ stats, matches }: LocalStatsTabProps) {
  if (!stats) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>🎮</Text>
        <Text style={styles.emptyText}>No hay estadísticas aún</Text>
        <Text style={styles.emptySubtext}>¡Juega tu primera partida!</Text>
      </View>
    );
  }

  // Debug: verificar que las stats tienen los valores correctos
  console.log('📊 [StatsScreen] Renderizando stats:', {
    totalGames: stats.totalGames,
    wins: stats.wins,
    losses: stats.losses,
    draws: stats.draws,
    aiStats: {
      gamesPlayed: stats.aiStats.gamesPlayed,
      wins: stats.aiStats.wins,
      losses: stats.aiStats.losses,
    },
  });

  return (
    <View>
      {/* Resumen General */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📈 Resumen General</Text>
        <View style={styles.statsGrid}>
          <StatItem label="Partidas" value={stats.totalGames.toString()} icon="🎯" />
          <StatItem label="Victorias" value={(stats.wins || 0).toString()} icon="🏆" color="#4CAF50" />
          <StatItem label="Derrotas" value={(stats.losses || 0).toString()} icon="❌" color="#F44336" />
          <StatItem label="Empates" value={(stats.draws || 0).toString()} icon="🤝" color="#FF9800" />
        </View>
        
        <View style={styles.winRateContainer}>
          <Text style={styles.winRateLabel}>Tasa de Victoria</Text>
          <View style={styles.winRateBarContainer}>
            <View style={[styles.winRateBar, { width: `${stats.winRate}%` }]} />
          </View>
          <Text style={styles.winRateValue}>{stats.winRate}%</Text>
        </View>
      </View>

      {/* PvP vs IA */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>⚔️ Por Modo de Juego</Text>
        
        <View style={styles.modeSection}>
          <Text style={styles.modeTitle}>👥 Jugador vs Jugador</Text>
          <View style={styles.modeStats}>
            <ModeStatItem label="Partidas" value={stats.pvpStats.gamesPlayed} />
            <ModeStatItem label="Victorias" value={stats.pvpStats.wins} />
            <ModeStatItem label="% Victoria" value={`${stats.pvpStats.winRate}%`} />
          </View>
        </View>

        <View style={styles.modeDivider} />

        <View style={styles.modeSection}>
          <Text style={styles.modeTitle}>🤖 Jugador vs IA</Text>
          <View style={styles.modeStats}>
            <ModeStatItem label="Partidas" value={stats.aiStats.gamesPlayed} />
            <ModeStatItem label="Victorias" value={stats.aiStats.wins} />
            <ModeStatItem label="% Victoria" value={`${stats.aiStats.winRate}%`} />
          </View>
        </View>
      </View>

      {/* Rachas */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🔥 Rachas</Text>
        <View style={styles.streakContainer}>
          <StreakItem label="Racha Actual" value={stats.currentStreak} icon="⚡" />
          <StreakItem label="Mejor Racha" value={stats.bestStreak} icon="🏅" />
        </View>
      </View>

      {/* Tiempo */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>⏱️ Estadísticas de Tiempo</Text>
        <TimeStatItem label="Tiempo Total Jugado" value={formatTime(stats.totalPlayTime)} />
        <TimeStatItem label="Duración Promedio" value={formatTime(stats.averageGameDuration)} />
        {stats.fastestWin && (
          <TimeStatItem label="Victoria Más Rápida" value={formatTime(stats.fastestWin)} />
        )}
        {stats.longestGame && (
          <TimeStatItem label="Partida Más Larga" value={formatTime(stats.longestGame)} />
        )}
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
    </View>
  );
}

// ============================================
// GLOBAL STATS TAB
// ============================================

interface GlobalStatsTabProps {
  leaderboard: any;
  myRank?: number;
  loading: boolean;
}

function GlobalStatsTab({ leaderboard, myRank, loading }: GlobalStatsTabProps) {
  const { user } = useAuth();
  const { playerStats } = useStats(user?.player_id);
  
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.loadingText}>Cargando ranking global...</Text>
      </View>
    );
  }

  // Buscar la posición del usuario en el leaderboard
  const myLeaderboardEntry = leaderboard?.players?.find((p: LeaderboardEntry) => p.playerId === user?.player_id);
  const myPosition = myLeaderboardEntry?.rank || myRank;
  const myRating = playerStats?.rating || myLeaderboardEntry?.rating || 1200;
  const totalPlayers = leaderboard?.players?.length || 0;
  const hasGames = (playerStats?.totalGames || 0) > 0;

  // Debug log
  console.log('[GlobalStatsTab] Debug info:', {
    userId: user?.player_id,
    username: user?.username,
    foundInLeaderboard: !!myLeaderboardEntry,
    totalGames: playerStats?.totalGames,
    hasGames,
    totalPlayers
  });

  return (
    <View>
      {/* Tarjeta de Posición del Usuario */}
      <View style={styles.myRankCard}>
        <Text style={styles.myRankLabel}>🏆 Tu Ranking Global</Text>
        <View style={styles.rankInfoContainer}>
          <View style={styles.rankMainInfo}>
            <Text style={styles.myRankValue}>#{myPosition || '---'}</Text>
            <Text style={styles.rankSubtext}>
              {hasGames ? `de ${totalPlayers} jugadores` : 'Sin clasificar'}
            </Text>
          </View>
          <View style={styles.rankDivider} />
          <View style={styles.rankStatsContainer}>
            <View style={styles.rankStatItem}>
              <Text style={styles.rankStatLabel}>Rating</Text>
              <Text style={styles.rankStatValue}>{myRating}</Text>
            </View>
            {playerStats && (
              <>
                <View style={styles.rankStatItem}>
                  <Text style={styles.rankStatLabel}>Victorias</Text>
                  <Text style={styles.rankStatValue}>{playerStats.wins}</Text>
                </View>
                <View style={styles.rankStatItem}>
                  <Text style={styles.rankStatLabel}>% Victoria</Text>
                  <Text style={styles.rankStatValue}>{playerStats.winRate}%</Text>
                </View>
              </>
            )}
          </View>
        </View>
      </View>

      {/* Mensaje informativo */}
      {!hasGames && (
        <View style={[styles.infoCard, styles.warningCard]}>
          <Text style={styles.infoIcon}>🎮</Text>
          <Text style={styles.infoText}>
            <Text style={styles.boldText}>¡Comienza a jugar para aparecer en el ranking!</Text>
            {'\n\n'}
            Para ser incluido en el ranking global necesitas jugar al menos 1 partida.
          </Text>
        </View>
      )}

      {/* Lista del Ranking Global */}
      <LeaderboardList 
        players={leaderboard?.players || []} 
        currentUserId={user?.player_id}
      />
    </View>
  );
}

// ============================================
// LEADERBOARD LIST
// ============================================

interface LeaderboardListProps {
  players: LeaderboardEntry[];
  currentUserId?: string;
}

function LeaderboardList({ players, currentUserId }: LeaderboardListProps) {
  const [selectedPlayer, setSelectedPlayer] = useState<LeaderboardEntry | null>(null);

  if (players.length === 0) {
    return (
      <View style={styles.emptyLeaderboardContainer}>
        <Text style={styles.emptyIcon}>🏆</Text>
        <Text style={styles.emptyText}>No hay jugadores en el ranking</Text>
        <Text style={styles.emptySubtext}>Sé el primero en aparecer</Text>
      </View>
    );
  }

  return (
    <>
      <View style={styles.leaderboardCard}>
        <Text style={styles.cardTitle}>🏆 Top Jugadores</Text>
        
        {players.map((player, index) => {
          const isCurrentUser = player.playerId === currentUserId;
          const rank = player.rank || index + 1;
          
          // Medallas para top 3
          const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '';
          
          return (
            <TouchableOpacity
              key={player.playerId}
              style={[
                styles.leaderboardItem,
                isCurrentUser && styles.leaderboardItemHighlight,
              ]}
              onPress={() => setSelectedPlayer(player)}
              activeOpacity={0.7}
            >
              {/* Posición */}
              <View style={styles.rankBadge}>
                {medal ? (
                  <Text style={styles.rankMedal}>{medal}</Text>
                ) : (
                  <Text style={styles.rankNumber}>#{rank}</Text>
                )}
              </View>

              {/* Información del jugador */}
              <View style={styles.playerInfo}>
                <View style={styles.playerNameRow}>
                  <Text style={[styles.playerName, isCurrentUser && styles.currentUserName]}>
                    {player.username}
                  </Text>
                  {isCurrentUser && <Text style={styles.youBadge}>Tú</Text>}
                </View>
                
                <View style={styles.playerStatsRow}>
                  <Text style={styles.playerStat}>⭐ {player.rating}</Text>
                  <Text style={styles.playerStatDivider}>•</Text>
                  <Text style={styles.playerStat}>🏆 {player.wins}V</Text>
                  <Text style={styles.playerStatDivider}>•</Text>
                  <Text style={styles.playerStat}>{player.winRate}%</Text>
                </View>
              </View>

              {/* Flecha para ver más */}
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Modal de detalles del jugador */}
      {selectedPlayer && (
        <PlayerDetailsModal
          player={selectedPlayer}
          isVisible={!!selectedPlayer}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </>
  );
}

// ============================================
// PLAYER DETAILS MODAL
// ============================================

interface PlayerDetailsModalProps {
  player: LeaderboardEntry;
  isVisible: boolean;
  onClose: () => void;
}

function PlayerDetailsModal({ player, isVisible, onClose }: PlayerDetailsModalProps) {
  if (!isVisible) return null;

  const rank = player.rank;
  const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null;
  
  // Calcular nivel basado en rating
  const getRatingLevel = (rating: number) => {
    if (rating >= 2000) return { emoji: '👑', text: 'Maestro', color: '#9C27B0' };
    if (rating >= 1600) return { emoji: '⭐', text: 'Experto', color: '#FF9800' };
    if (rating >= 1200) return { emoji: '🎯', text: 'Avanzado', color: '#2196F3' };
    if (rating >= 800) return { emoji: '📈', text: 'Intermedio', color: '#4CAF50' };
    return { emoji: '🌱', text: 'Principiante', color: '#9E9E9E' };
  };
  
  const level = getRatingLevel(player.rating);
  const totalGames = player.totalGames || 0;
  const losses = totalGames - player.wins;

  return (
    <View style={styles.modalOverlay}>
      <TouchableOpacity 
        style={styles.modalBackdrop} 
        activeOpacity={1}
        onPress={onClose}
      />
      
      <View style={styles.modalContent}>
        {/* Header con Avatar y Medalla */}
        <View style={styles.modalHeader}>
          <View style={styles.modalHeaderLeft}>
            <View style={styles.modalAvatarContainer}>
              <Text style={styles.modalAvatarText}>
                {player.username.substring(0, 2).toUpperCase()}
              </Text>
              {medal && <Text style={styles.modalMedalBadge}>{medal}</Text>}
            </View>
            <View style={styles.modalHeaderInfo}>
              <Text style={styles.modalPlayerName}>{player.username}</Text>
              <View style={styles.modalRankBadge}>
                <Text style={styles.modalRankText}>#{rank}</Text>
                <View style={[styles.modalLevelBadge, { backgroundColor: level.color }]}>
                  <Text style={styles.modalLevelText}>{level.emoji} {level.text}</Text>
                </View>
              </View>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
          {/* Rating Destacado */}
          <View style={styles.modalRatingCard}>
            <View style={styles.modalRatingMain}>
              <Text style={styles.modalRatingLabel}>⭐ Rating Actual</Text>
              <Text style={styles.modalRatingValue}>{player.rating}</Text>
            </View>
          </View>

          {/* Resumen de Victorias/Derrotas */}
          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>📊 Resumen de Partidas</Text>
            <View style={styles.modalWinLossBar}>
              <View 
                style={[
                  styles.modalWinBar, 
                  { width: `${(player.wins / totalGames) * 100}%` }
                ]} 
              />
            </View>
            <View style={styles.modalWinLossLegend}>
              <View style={styles.modalLegendItem}>
                <View style={[styles.modalLegendDot, { backgroundColor: '#4CAF50' }]} />
                <Text style={styles.modalLegendText}>
                  {player.wins}V ({((player.wins / totalGames) * 100).toFixed(1)}%)
                </Text>
              </View>
              <View style={styles.modalLegendItem}>
                <View style={[styles.modalLegendDot, { backgroundColor: '#F44336' }]} />
                <Text style={styles.modalLegendText}>
                  {losses}D ({((losses / totalGames) * 100).toFixed(1)}%)
                </Text>
              </View>
            </View>
          </View>

          {/* Stats en Grid */}
          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>🎯 Estadísticas Detalladas</Text>
            <View style={styles.modalStatsGrid}>
              <View style={styles.modalStatItem}>
                <Text style={styles.modalStatIcon}>🎮</Text>
                <Text style={styles.modalStatValue}>{totalGames}</Text>
                <Text style={styles.modalStatLabel}>Partidas</Text>
              </View>
              <View style={styles.modalStatItem}>
                <Text style={styles.modalStatIcon}>🏆</Text>
                <Text style={[styles.modalStatValue, { color: '#4CAF50' }]}>{player.wins}</Text>
                <Text style={styles.modalStatLabel}>Victorias</Text>
              </View>
              <View style={styles.modalStatItem}>
                <Text style={styles.modalStatIcon}>📈</Text>
                <Text style={styles.modalStatValue}>{player.winRate}%</Text>
                <Text style={styles.modalStatLabel}>Tasa Victoria</Text>
              </View>
              <View style={styles.modalStatItem}>
                <Text style={styles.modalStatIcon}>❌</Text>
                <Text style={[styles.modalStatValue, { color: '#F44336' }]}>{losses}</Text>
                <Text style={styles.modalStatLabel}>Derrotas</Text>
              </View>
            </View>
          </View>

          {/* Footer con info adicional */}
          <View style={styles.modalFooter}>
            <Text style={styles.modalFooterText}>
              Miembro desde {new Date().getFullYear()}
            </Text>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

// ============================================
// COMPONENTS
// ============================================

function StatItem({ label, value, icon, color }: { label: string; value: string; icon: string; color?: string }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={[styles.statValue, color && { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ModeStatItem({ label, value }: { label: string; value: number | string }) {
  return (
    <View style={styles.modeStatItem}>
      <Text style={styles.modeStatLabel}>{label}</Text>
      <Text style={styles.modeStatValue}>{value}</Text>
    </View>
  );
}

function StreakItem({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <View style={styles.streakItem}>
      <Text style={styles.streakIcon}>{icon}</Text>
      <View>
        <Text style={styles.streakValue}>{value}</Text>
        <Text style={styles.streakLabel}>{label}</Text>
      </View>
    </View>
  );
}

function TimeStatItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.timeStatItem}>
      <Text style={styles.timeStatLabel}>{label}</Text>
      <Text style={styles.timeStatValue}>{value}</Text>
    </View>
  );
}

function MatchHistoryItem({ match }: { match: any }) {
  const resultColor = match.result === 'win' ? '#4CAF50' : match.result === 'loss' ? '#F44336' : '#FF9800';
  const resultIcon = match.result === 'win' ? '✓' : match.result === 'loss' ? '✗' : '=';

  return (
    <View style={styles.matchItem}>
      <View style={[styles.matchResultBadge, { backgroundColor: resultColor }]}>
        <Text style={styles.matchResultText}>{resultIcon}</Text>
      </View>
      <View style={styles.matchDetails}>
        <Text style={styles.matchOpponent}>
          vs {match.opponentName || (match.mode === 'ai' ? `IA (Nivel ${match.aiDifficulty})` : 'Oponente')}
        </Text>
        <Text style={styles.matchInfo}>
          {new Date(match.endTime).toLocaleDateString()} • {formatTime(match.duration)}
        </Text>
      </View>
      <Text style={styles.matchMoves}>{match.totalMoves} mov</Text>
    </View>
  );
}

function LeaderboardRow({ player }: { player: LeaderboardEntry }) {
  const getRankStyle = (rank: number) => {
    if (rank === 1) return styles.goldRank;
    if (rank === 2) return styles.silverRank;
    if (rank === 3) return styles.bronzeRank;
    return {};
  };

  return (
    <View style={styles.leaderboardRow}>
      <Text style={[styles.leaderboardRank, getRankStyle(player.rank)]}>{player.rank}</Text>
      <View style={styles.leaderboardPlayer}>
        <Text style={styles.leaderboardName}>{player.username}</Text>
        <Text style={styles.leaderboardWinRate}>{player.winRate}% victoria</Text>
      </View>
      <Text style={styles.leaderboardRating}>{player.rating}</Text>
      <Text style={styles.leaderboardWins}>{player.wins}/{player.totalGames}</Text>
    </View>
  );
}

// ============================================
// UTILITIES
// ============================================

function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: Colors.secondary,
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.accent,
    marginRight: 12,
  },
  backButtonText: {
    color: Colors.accent,
    fontSize: 16,
    fontWeight: '600',
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.accent,
  },
  username: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginTop: 4,
  },
  userRating: {
    fontSize: 13,
    color: Colors.accent,
    marginTop: 2,
    fontWeight: '600',
  },
  syncIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  syncText: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
  
  // Tabs
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.secondary,
    paddingHorizontal: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: Colors.accent,
  },
  tabText: {
    fontSize: 15,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  tabTextActive: {
    color: Colors.accent,
  },
  
  // Content
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  
  // Card
  card: {
    backgroundColor: Colors.secondary,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 16,
  },
  
  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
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
    color: Colors.accent,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
  
  // Win Rate
  winRateContainer: {
    marginTop: 8,
  },
  winRateLabel: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 8,
  },
  winRateBarContainer: {
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 6,
    overflow: 'hidden',
  },
  winRateBar: {
    height: '100%',
    backgroundColor: Colors.accent,
  },
  winRateValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.accent,
    textAlign: 'center',
    marginTop: 8,
  },
  
  // Mode Stats
  modeSection: {
    marginBottom: 12,
  },
  modeTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text.primary,
    marginBottom: 10,
  },
  modeStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modeStatItem: {
    alignItems: 'center',
  },
  modeStatLabel: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginBottom: 4,
  },
  modeStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.accent,
  },
  modeDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 12,
  },
  
  // Streak
  streakContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  streakItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  streakIcon: {
    fontSize: 32,
  },
  streakValue: {
    fontSize: 26,
    fontWeight: 'bold',
    color: Colors.accent,
  },
  streakLabel: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
  
  // Time Stats
  timeStatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  timeStatLabel: {
    fontSize: 14,
    color: Colors.text.secondary,
  },
  timeStatValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.accent,
  },
  
  // Match History
  matchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  matchResultBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  matchResultText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  matchDetails: {
    flex: 1,
  },
  matchOpponent: {
    fontSize: 14,
    color: Colors.text.primary,
    fontWeight: '500',
  },
  matchInfo: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  matchMoves: {
    fontSize: 13,
    color: Colors.text.secondary,
  },
  noMatchesText: {
    fontSize: 14,
    color: Colors.text.secondary,
    textAlign: 'center',
    paddingVertical: 20,
    fontStyle: 'italic',
  },
  
  // Header info
  headerInfo: {
    flex: 1,
  },
  
  // Leaderboard
  myRankCard: {
    backgroundColor: Colors.secondary,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: Colors.accent,
  },
  myRankLabel: {
    fontSize: 18,
    color: Colors.accent,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  rankInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  rankMainInfo: {
    alignItems: 'center',
    flex: 1,
  },
  myRankValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: Colors.accent,
  },
  rankSubtext: {
    fontSize: 13,
    color: Colors.text.secondary,
    marginTop: 4,
  },
  rankDivider: {
    width: 2,
    height: 80,
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    marginHorizontal: 20,
  },
  rankStatsContainer: {
    flex: 1,
    gap: 12,
  },
  rankStatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rankStatLabel: {
    fontSize: 13,
    color: Colors.text.secondary,
  },
  rankStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.accent,
  },
  infoCard: {
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  warningCard: {
    backgroundColor: 'rgba(255, 165, 0, 0.1)',
    borderColor: 'rgba(255, 165, 0, 0.3)',
  },
  infoIcon: {
    fontSize: 24,
    marginTop: 2,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: Colors.text.secondary,
    lineHeight: 18,
  },
  boldText: {
    fontWeight: 'bold',
    color: Colors.text.primary,
    fontSize: 14,
  },
  leaderboardHeader: {
    flexDirection: 'row',
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 8,
  },
  leaderboardHeaderText: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  leaderboardRank: {
    flex: 1,
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.text.secondary,
  },
  goldRank: { color: '#FFD700' },
  silverRank: { color: '#C0C0C0' },
  bronzeRank: { color: '#CD7F32' },
  leaderboardPlayer: {
    flex: 3,
  },
  leaderboardName: {
    fontSize: 15,
    color: Colors.text.primary,
    fontWeight: '600',
  },
  leaderboardWinRate: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  leaderboardRating: {
    flex: 2,
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.accent,
    textAlign: 'right',
  },
  leaderboardWins: {
    flex: 2,
    fontSize: 13,
    color: Colors.text.secondary,
    textAlign: 'right',
  },
  
  // Loading & Error
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginTop: 12,
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 15,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 15,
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
    color: Colors.text.primary,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.text.secondary,
  },
  
  // Leaderboard List
  leaderboardCard: {
    backgroundColor: Colors.secondary,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  leaderboardItemHighlight: {
    backgroundColor: 'rgba(255, 193, 7, 0.1)',
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  rankBadge: {
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text.secondary,
  },
  rankMedal: {
    fontSize: 24,
  },
  playerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  playerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  playerName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  currentUserName: {
    color: Colors.accent,
  },
  youBadge: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.accent,
    backgroundColor: 'rgba(255, 193, 7, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 8,
  },
  playerStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playerStat: {
    fontSize: 13,
    color: Colors.text.secondary,
  },
  playerStatDivider: {
    fontSize: 13,
    color: Colors.text.secondary,
    marginHorizontal: 8,
  },
  chevron: {
    fontSize: 24,
    color: Colors.text.secondary,
    marginLeft: 8,
  },
  emptyLeaderboardContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  
  // Player Details Modal
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
  },
  modalContent: {
    backgroundColor: Colors.secondary,
    borderRadius: 24,
    width: '95%',
    maxHeight: '90%',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Colors.accent,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    backgroundColor: 'rgba(255, 193, 7, 0.1)',
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  modalAvatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  modalAvatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  modalMedalBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    fontSize: 24,
  },
  modalHeaderInfo: {
    flex: 1,
  },
  modalPlayerName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 6,
  },
  modalRankBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalRankText: {
    fontSize: 16,
    color: Colors.accent,
    fontWeight: '700',
  },
  modalLevelBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  modalLevelText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FFF',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 22,
    color: Colors.text.primary,
    fontWeight: 'bold',
  },
  modalBody: {
    padding: 20,
  },
  
  // Modal Rating Card
  modalRatingCard: {
    backgroundColor: 'linear-gradient(135deg, rgba(255, 193, 7, 0.2), rgba(255, 152, 0, 0.1))',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 193, 7, 0.3)',
    alignItems: 'center',
  },
  modalRatingMain: {
    alignItems: 'center',
  },
  modalRatingLabel: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 8,
    fontWeight: '600',
  },
  modalRatingValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: Colors.accent,
    marginBottom: 4,
  },
  modalPeakRating: {
    fontSize: 13,
    color: Colors.text.secondary,
    fontWeight: '500',
  },
  
  // Modal Sections
  modalSection: {
    marginBottom: 24,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 14,
  },
  
  // Win/Loss Bar
  modalWinLossBar: {
    flexDirection: 'row',
    height: 12,
    backgroundColor: '#F44336',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 12,
  },
  modalWinBar: {
    backgroundColor: '#4CAF50',
  },
  modalDrawBar: {
    backgroundColor: '#FF9800',
  },
  modalWinLossLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
  },
  modalLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  modalLegendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  modalLegendText: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  
  // Stats Grid
  modalStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  modalStatItem: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  modalStatIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  modalStatValue: {
    fontSize: 26,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 4,
  },
  modalStatLabel: {
    fontSize: 11,
    color: Colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '600',
  },
  
  // Streaks
  modalStreaksContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalStreakCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 193, 7, 0.1)',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 193, 7, 0.2)',
  },
  modalStreakIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  modalStreakValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.accent,
    marginBottom: 4,
  },
  modalStreakLabel: {
    fontSize: 11,
    color: Colors.text.secondary,
    textAlign: 'center',
    fontWeight: '600',
  },
  
  // Modal Footer
  modalFooter: {
    paddingTop: 16,
    paddingBottom: 8,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  modalFooterText: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontStyle: 'italic',
  },
});

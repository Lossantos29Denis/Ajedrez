/**
 * Menú del juego 2048
 * Navegación y opciones para el juego 2048
 */

import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    BackHandler,
    Modal,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import MenuCard from '../../components/MenuCard';
import MenuFooter from '../../components/MenuFooter';
import MenuHeader from '../../components/MenuHeader';
import { useAuth } from '../../contexts/AuthContext';
import { useGame2048Stats } from '../../hooks/useGame2048Stats';

interface MenuOption {
  id: number;
  name: string;
  description: string;
  icon: string;
  color: string;
  route?: string;
  action?: () => void;
}

export default function Game2048Menu() {
  const router = useRouter();
  const { user } = useAuth();
  const { stats, resetStats } = useGame2048Stats();
  const [timerModalVisible, setTimerModalVisible] = useState(false);
  const [selectedMinutes, setSelectedMinutes] = useState<number | null>(5);
  const [customMinutes, setCustomMinutes] = useState('');

  // Manejar el botón de retroceso del móvil solo cuando la pantalla esté enfocada
  useFocusEffect(
    React.useCallback(() => {
      const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
        router.replace('/game-selection');
        return true;
      });

      return () => backHandler.remove();
    }, [router])
  );

  const handleResetStats = () => {
    Alert.alert(
      'Reiniciar Estadísticas',
      '¿Estás seguro de que quieres borrar todas tus estadísticas del 2048? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reiniciar',
          style: 'destructive',
          onPress: async () => {
            await resetStats();
            Alert.alert('✅ Listo', 'Las estadísticas han sido reiniciadas');
          },
        },
      ]
    );
  };

  const menuOptions: MenuOption[] = [
    {
      id: 1,
      name: 'Jugar',
      description: 'Comienza una nueva partida de 2048',
      icon: '🎮',
      color: '#f5576c',
      action: () => setTimerModalVisible(true),
    },
    {
      id: 2,
      name: 'Estadísticas Personales',
      description: 'Revisa tu progreso y récords',
      icon: '📊',
      color: '#4facfe',
      route: '/(tabs)/stats2048',
    },
    {
      id: 3,
      name: 'Ranking Global',
      description: 'Compite con jugadores de todo el mundo',
      icon: '🏆',
      color: '#FFD700',
      route: '/(tabs)/leaderboard2048',
    },
    {
      id: 4,
      name: 'Cómo Jugar',
      description: 'Aprende las reglas del juego',
      icon: '📖',
      color: '#f093fb',
      route: '/(tabs)/tutorial2048',
    },
    {
      id: 5,
      name: 'Volver al Hub',
      description: 'Regresar al menú principal',
      icon: '🏠',
      color: '#696969',
      route: '/game-selection',
    },
  ];

  const showHowToPlay = () => {
    Alert.alert(
      '📖 Cómo Jugar 2048',
      '🎯 Objetivo: Alcanzar la ficha 2048\n\n' +
        '🎮 Controles:\n' +
        '• Desliza en cualquier dirección\n' +
        '• Todas las fichas se mueven juntas\n\n' +
        '🔢 Reglas:\n' +
        '• Dos fichas iguales se fusionan\n' +
        '• Cada fusión suma puntos\n' +
        '• Aparece una nueva ficha tras cada movimiento\n\n' +
        '🏆 Ganas: Al crear la ficha 2048\n' +
        '💀 Pierdes: Sin movimientos posibles',
      [{ text: 'Entendido', style: 'default' }]
    );
  };

  const handleMenuPress = (option: MenuOption) => {
    if (option.action) {
      option.action();
    } else if (option.route) {
      router.push(option.route as any);
    }
  };

  const startGameWithTimer = (minutes: number | null) => {
    setTimerModalVisible(false);
    const seconds = minutes ? Math.round(minutes * 60) : 0;
    router.push({
      pathname: '/(tabs)/game2048',
      params: { timer: String(seconds) },
    } as any);
  };

  const handleQuickSelect = (minutes: number) => {
    setSelectedMinutes(minutes);
    setCustomMinutes('');
  };

  const handleStart = () => {
    if (customMinutes.trim().length > 0) {
      const parsed = Number(customMinutes);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        Alert.alert('Tiempo invalido', 'Introduce minutos validos (mayor que 0).');
        return;
      }
      startGameWithTimer(parsed);
      return;
    }

    if (selectedMinutes === null) {
      startGameWithTimer(null);
      return;
    }

    startGameWithTimer(selectedMinutes);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <MenuHeader icon={'🎯'} title={'2048'} subtitle={'Puzzle Numérico'} backgroundColor={'#151515'} accentColor={'#f5576c'} user={undefined} />

      {/* User Info */}
      {user && (
        <View style={styles.userInfo}>
          <Text style={styles.username}>👤 {user.username}</Text>
          {stats && (
            <View style={styles.quickStats}>
              <View style={styles.quickStat}>
                <Text style={styles.quickStatLabel}>Record</Text>
                <Text style={styles.quickStatValue}>{stats.highScore}</Text>
              </View>
              <View style={styles.quickStat}>
                <Text style={styles.quickStatLabel}>Partidas</Text>
                <Text style={styles.quickStatValue}>{stats.totalGames}</Text>
              </View>
              <View style={styles.quickStat}>
                <Text style={styles.quickStatLabel}>Victorias</Text>
                <Text style={styles.quickStatValue}>{stats.wins}</Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Menu Options */}
      <ScrollView
        style={styles.menuContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.menuContent}
      >
        {menuOptions.map((option) => (
          <MenuCard
            key={option.id}
            icon={option.icon}
            title={option.name}
            description={option.description}
            color={option.color}
            onPress={() => handleMenuPress(option)}
            arrow={'›'}
          />
        ))}

        {/* Reset Button */}
        <TouchableOpacity
          style={styles.resetButton}
          onPress={handleResetStats}
          activeOpacity={0.7}
        >
          <Text style={styles.resetButtonText}>🔄 Reiniciar Estadísticas</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Footer */}
      <MenuFooter text={'🎯 Alcanza el 2048 y más allá 🚀'} backgroundColor={'#151515'} />

      <Modal
        transparent
        animationType="fade"
        visible={timerModalVisible}
        onRequestClose={() => setTimerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>⏱️ Configura tu tiempo</Text>
            <Text style={styles.modalSubtitle}>Elige un limite o juega sin reloj</Text>

            <View style={styles.quickTimesRow}>
              {[3, 5, 10, 15].map((minutes) => (
                <TouchableOpacity
                  key={minutes}
                  style={[
                    styles.quickTimeButton,
                    selectedMinutes === minutes && styles.quickTimeButtonActive,
                  ]}
                  onPress={() => handleQuickSelect(minutes)}
                >
                  <Text
                    style={[
                      styles.quickTimeText,
                      selectedMinutes === minutes && styles.quickTimeTextActive,
                    ]}
                  >
                    {minutes} min
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[
                styles.quickTimeButton,
                styles.noLimitButton,
                selectedMinutes === null && styles.quickTimeButtonActive,
              ]}
              onPress={() => {
                setSelectedMinutes(null);
                setCustomMinutes('');
              }}
            >
              <Text
                style={[
                  styles.quickTimeText,
                  selectedMinutes === null && styles.quickTimeTextActive,
                ]}
              >
                Sin limite
              </Text>
            </TouchableOpacity>

            <View style={styles.customInputRow}>
              <Text style={styles.customLabel}>Personalizado:</Text>
              <TextInput
                value={customMinutes}
                onChangeText={setCustomMinutes}
                placeholder="Minutos"
                placeholderTextColor="#888"
                keyboardType="numeric"
                style={styles.customInput}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancel]}
                onPress={() => setTimerModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalStart, styles.modalButtonLast]}
                onPress={handleStart}
              >
                <Text style={styles.modalButtonText}>Empezar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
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
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerIcon: {
    fontSize: 48,
    marginRight: 16,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#f5576c',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#ffffff80',
    fontStyle: 'italic',
  },
  userInfo: {
    backgroundColor: 'rgba(245, 87, 108, 0.1)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(245, 87, 108, 0.3)',
  },
  username: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '600',
    marginBottom: 12,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  quickStat: {
    alignItems: 'center',
  },
  quickStatLabel: {
    fontSize: 11,
    color: '#ffffff70',
    marginBottom: 4,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  quickStatValue: {
    fontSize: 20,
    color: '#f5576c',
    fontWeight: 'bold',
  },
  menuContainer: {
    flex: 1,
  },
  menuContent: {
    padding: 20,
    paddingBottom: 40,
  },
  menuCard: {
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardIcon: {
    fontSize: 28,
  },
  textContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 13,
    color: '#ffffffd0',
  },
  arrowContainer: {
    marginLeft: 12,
  },
  arrow: {
    fontSize: 32,
    color: '#ffffff',
    fontWeight: '300',
  },
  resetButton: {
    backgroundColor: '#696969',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#ffffff20',
  },
  resetButtonText: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: '600',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#151515',
    borderTopWidth: 1,
    borderTopColor: '#ffffff15',
  },
  footerText: {
    color: '#ffffff70',
    fontSize: 13,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#141414',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#ffffff15',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  modalSubtitle: {
    color: '#ffffff80',
    marginBottom: 16,
    fontSize: 13,
  },
  quickTimesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  quickTimeButton: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: '#1f1f1f',
    borderWidth: 1,
    borderColor: '#2e2e2e',
    marginRight: 10,
    marginBottom: 10,
  },
  quickTimeButtonActive: {
    backgroundColor: '#f5576c',
    borderColor: '#f5576c',
  },
  quickTimeText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 12,
  },
  quickTimeTextActive: {
    color: '#0a0a0a',
  },
  noLimitButton: {
    alignSelf: 'flex-start',
  },
  customInputRow: {
    marginTop: 8,
    marginBottom: 16,
  },
  customLabel: {
    color: '#ffffff80',
    marginBottom: 6,
  },
  customInput: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2e2e2e',
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#fff',
    backgroundColor: '#1f1f1f',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: 12,
  },
  modalButtonLast: {
    marginRight: 0,
  },
  modalCancel: {
    backgroundColor: '#2a2a2a',
  },
  modalStart: {
    backgroundColor: '#f5576c',
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
});

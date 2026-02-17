// screens/SettingsScreen.tsx
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    BackHandler,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';
import { useGameConfig } from '../../hooks/useGameConfig';

export default function SettingsScreen() {
  const { config, updateConfig, resetConfig, isLoading } = useGameConfig();
  const { user, logout } = useAuth();
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const router = useRouter();
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);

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

  const handleBackToHub = () => {
    router.replace('/(tabs)/menu');
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Cargando configuración...</Text>
      </SafeAreaView>
    );
  }

  // Función para mostrar feedback temporal
  const showTempFeedback = () => {
    setShowSavedFeedback(true);
    setTimeout(() => setShowSavedFeedback(false), 2000);
  };

  // Función auxiliar para actualizar con feedback
  const handleUpdateWithFeedback = async (updateFunction: () => Promise<boolean>) => {
    const success = await updateFunction();
    if (success) {
      showTempFeedback();
    }
  };

  const handleResetConfig = () => {
    Alert.alert(
      "Restablecer Configuración",
      "¿Estás seguro de que quieres restablecer toda la configuración a los valores por defecto? Esta acción no se puede deshacer.",
      [
        { 
          text: "Cancelar", 
          style: "cancel" 
        },
        { 
          text: "Restablecer", 
          style: "destructive",
          onPress: async () => {
            const success = await resetConfig();
            if (success) {
              Alert.alert(
                "Configuración Restablecida",
                "La configuración se ha restablecido correctamente a los valores por defecto.",
                [{ text: "Aceptar" }]
              );
            } else {
              Alert.alert(
                "Error",
                "No se pudo restablecer la configuración. Inténtalo de nuevo.",
                [{ text: "Aceptar" }]
              );
            }
          }
        }
      ]
    );
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    return `${minutes} minuto${minutes !== 1 ? 's' : ''}`;
  };

  // Manejadores de cambios
  const handleTimeControlChange = (timeControl: 'blitz' | 'rapid' | 'classical' | 'custom') => {
    let initialTime = config.timeSettings.initialTime;
    let increment = config.timeSettings.increment;

    switch (timeControl) {
      case 'blitz':
        initialTime = 180;
        increment = 0;
        break;
      case 'rapid':
        initialTime = 600;
        increment = 0;
        break;
      case 'classical':
        initialTime = 1800;
        increment = 0;
        break;
      case 'custom':
        // Mantener los valores actuales
        break;
    }

    handleUpdateWithFeedback(() => updateConfig({
      timeSettings: {
        ...config.timeSettings,
        timeControl,
        initialTime,
        increment
      }
    }));
  };

  const handleInitialTimeChange = (time: number) => {
    handleUpdateWithFeedback(() => updateConfig({
      timeSettings: {
        ...config.timeSettings,
        timeControl: 'custom',
        initialTime: time
      }
    }));
  };

  const handleIncrementChange = (inc: number) => {
    handleUpdateWithFeedback(() => updateConfig({
      timeSettings: {
        ...config.timeSettings,
        increment: inc
      }
    }));
  };

  const handleDifficultyChange = (level: number) => {
    handleUpdateWithFeedback(() => updateConfig({
      aiSettings: {
        ...config.aiSettings,
        difficulty: level
      }
    }));
  };

  const handleBoardThemeChange = (theme: 'classic' | 'green' | 'blue' | 'dark' | 'wood') => {
    handleUpdateWithFeedback(() => updateConfig({
      appearance: {
        ...config.appearance,
        boardTheme: theme
      }
    }));
  };

  const handleSoundToggle = (value: boolean) => {
    handleUpdateWithFeedback(() => updateConfig({
      appearance: {
        ...config.appearance,
        soundEnabled: value
      }
    }));
  };

  const handleAnimationsToggle = (value: boolean) => {
    handleUpdateWithFeedback(() => updateConfig({
      appearance: {
        ...config.appearance,
        animations: value
      }
    }));
  };

  const handleLegalMovesToggle = (value: boolean) => {
    handleUpdateWithFeedback(() => updateConfig({
      appearance: {
        ...config.appearance,
        showLegalMoves: value
      }
    }));
  };

  const handleHighlightLastMoveToggle = (value: boolean) => {
    handleUpdateWithFeedback(() => updateConfig({
      appearance: {
        ...config.appearance,
        highlightLastMove: value
      }
    }));
  };

  const handleEnableUndoToggle = (value: boolean) => {
    handleUpdateWithFeedback(() => updateConfig({
      gameSettings: {
        ...config.gameSettings,
        enableUndo: value
      }
    }));
  };

  const handleConfirmResignToggle = (value: boolean) => {
    handleUpdateWithFeedback(() => updateConfig({
      gameSettings: {
        ...config.gameSettings,
        confirmResign: value
      }
    }));
  };

  const handleAutoPromoteToggle = (value: boolean) => {
    handleUpdateWithFeedback(() => updateConfig({
      gameSettings: {
        ...config.gameSettings,
        autoPromoteToQueen: value
      }
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(tabs)/menu')} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Atrás</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Configuración</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        
        {/* Configuración de Tiempo */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚡ Configuración de Tiempo</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Tiempo Inicial</Text>
            <View style={styles.timeOptions}>
              {[60, 180, 300, 600, 900].map((time) => (
                <TouchableOpacity
                  key={time}
                  style={[
                    styles.timeOption,
                    config.timeSettings.initialTime === time && styles.timeOptionSelected
                  ]}
                  onPress={() => handleInitialTimeChange(time)}
                >
                  <Text style={[
                    styles.timeOptionText,
                    config.timeSettings.initialTime === time && styles.timeOptionTextSelected
                  ]}>
                    {formatTime(time)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Control de Tiempo</Text>
            <View style={styles.timeControlOptions}>
              {[
                { label: 'Blitz', value: 'blitz' },
                { label: 'Rápido', value: 'rapid' },
                { label: 'Clásico', value: 'classical' },
                { label: 'Personalizado', value: 'custom' }
              ].map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.timeControlOption,
                    config.timeSettings.timeControl === option.value && styles.timeControlOptionSelected
                  ]}
                  onPress={() => handleTimeControlChange(option.value as any)}
                >
                  <Text style={[
                    styles.timeControlText,
                    config.timeSettings.timeControl === option.value && styles.timeControlTextSelected
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Incremento por movimiento</Text>
            <View style={styles.incrementOptions}>
              {[0, 1, 2, 5, 10].map((inc) => (
                <TouchableOpacity
                  key={inc}
                  style={[
                    styles.incrementOption,
                    config.timeSettings.increment === inc && styles.incrementOptionSelected
                  ]}
                  onPress={() => handleIncrementChange(inc)}
                >
                  <Text style={[
                    styles.incrementText,
                    config.timeSettings.increment === inc && styles.incrementTextSelected
                  ]}>
                    +{inc}s
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Configuración de IA */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🤖 Configuración de IA</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Dificultad de la IA</Text>
            <View style={styles.difficultyOptions}>
              {[1, 2, 3, 4, 5].map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.difficultyOption,
                    config.aiSettings.difficulty === level && styles.difficultyOptionSelected
                  ]}
                  onPress={() => handleDifficultyChange(level)}
                >
                  <Text style={[
                    styles.difficultyText,
                    config.aiSettings.difficulty === level && styles.difficultyTextSelected
                  ]}>
                    {['Fácil', 'Medio', 'Difícil', 'Experto', 'Maestro'][level - 1]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Configuración de Apariencia */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎨 Apariencia</Text>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Tema del tablero</Text>
            <View style={styles.themeOptions}>
              {['classic', 'green', 'blue', 'dark', 'wood'].map((theme) => (
                <TouchableOpacity
                  key={theme}
                  style={[
                    styles.themeOption,
                    { backgroundColor: getThemeColor(theme) },
                    config.appearance.boardTheme === theme && styles.themeOptionSelected
                  ]}
                  onPress={() => handleBoardThemeChange(theme as any)}
                />
              ))}
            </View>
          </View>

          <View style={styles.switchSetting}>
            <Text style={styles.settingLabel}>Sonidos</Text>
            <Switch
              value={config.appearance.soundEnabled}
              onValueChange={handleSoundToggle}
              trackColor={{ false: '#767577', true: Colors.accent }}
            />
          </View>

          <View style={styles.switchSetting}>
            <Text style={styles.settingLabel}>Animaciones</Text>
            <Switch
              value={config.appearance.animations}
              onValueChange={handleAnimationsToggle}
              trackColor={{ false: '#767577', true: Colors.accent }}
            />
          </View>

          <View style={styles.switchSetting}>
            <Text style={styles.settingLabel}>Mostrar movimientos legales</Text>
            <Switch
              value={config.appearance.showLegalMoves}
              onValueChange={handleLegalMovesToggle}
              trackColor={{ false: '#767577', true: Colors.accent }}
            />
          </View>

          <View style={styles.switchSetting}>
            <Text style={styles.settingLabel}>Resaltar último movimiento</Text>
            <Switch
              value={config.appearance.highlightLastMove}
              onValueChange={handleHighlightLastMoveToggle}
              trackColor={{ false: '#767577', true: Colors.accent }}
            />
          </View>
        </View>

        {/* Configuración de Juego */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>♟️ Configuración de Juego</Text>
          
          <View style={styles.switchSetting}>
            <Text style={styles.settingLabel}>Permitir deshacer movimiento</Text>
            <Switch
              value={config.gameSettings.enableUndo}
              onValueChange={handleEnableUndoToggle}
              trackColor={{ false: '#767577', true: Colors.accent }}
            />
          </View>

          <View style={styles.switchSetting}>
            <Text style={styles.settingLabel}>Confirmar al rendirse</Text>
            <Switch
              value={config.gameSettings.confirmResign}
              onValueChange={handleConfirmResignToggle}
              trackColor={{ false: '#767577', true: Colors.accent }}
            />
          </View>

          <View style={styles.switchSetting}>
            <Text style={styles.settingLabel}>Promoción automática a Dama</Text>
            <Switch
              value={config.gameSettings.autoPromoteToQueen}
              onValueChange={handleAutoPromoteToggle}
              trackColor={{ false: '#767577', true: Colors.accent }}
            />
          </View>
        </View>

        {/* Sección de Cuenta */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👤 Cuenta</Text>
          
          <View style={styles.accountInfo}>
            <Text style={styles.accountLabel}>Usuario:</Text>
            <Text style={styles.accountValue}>{user?.username}</Text>
          </View>
          
          {user?.email && (
            <View style={styles.accountInfo}>
              <Text style={styles.accountLabel}>Email:</Text>
              <Text style={styles.accountValue}>{user.email}</Text>
            </View>
          )}
          
          <View style={styles.accountInfo}>
            <Text style={styles.accountLabel}>Rating:</Text>
            <Text style={styles.accountValue}>{user?.rating || 1200}</Text>
          </View>
          
          <TouchableOpacity style={styles.logoutButton} onPress={handleBackToHub}>
            <Text style={styles.logoutButtonText}>🎮 Volver al HUB</Text>
          </TouchableOpacity>
        </View>

        {/* Botón de reset */}
        <TouchableOpacity style={styles.resetButton} onPress={handleResetConfig}>
          <Text style={styles.resetButtonText}>Restablecer Configuración</Text>
        </TouchableOpacity>

        <View style={styles.spacer} />
      </ScrollView>

      {showSavedFeedback && (
        <View style={styles.savedFeedback}>
          <Text style={styles.savedFeedbackText}>✓ Configuración guardada</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

// Función auxiliar para colores de temas
const getThemeColor = (theme: string) => {
  const colors: { [key: string]: string } = {
    classic: '#F0D9B5',
    green: '#B0C4B1',
    blue: '#A7C7E7',
    dark: '#769656',
    wood: '#D2B48C'
  };
  return colors[theme] || colors.classic;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  loadingText: {
    color: Colors.text.primary,
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
    backgroundColor: 'rgba(13, 27, 42, 0.9)',
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: Colors.accent,
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text.primary,
    textAlign: 'center',
  },
  placeholder: {
    width: 50,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  section: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.accent,
    marginBottom: 12,
  },
  settingItem: {
    marginBottom: 16,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  switchSetting: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  settingLabel: {
    fontSize: 14,
    color: Colors.text.primary,
    flex: 1,
  },
  timeOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  timeOptionSelected: {
    backgroundColor: Colors.accent,
  },
  timeOptionText: {
    color: Colors.text.primary,
    fontSize: 12,
  },
  timeOptionTextSelected: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
  timeControlOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeControlOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  timeControlOptionSelected: {
    backgroundColor: Colors.accent,
  },
  timeControlText: {
    color: Colors.text.primary,
    fontSize: 12,
  },
  timeControlTextSelected: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
  incrementOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  incrementOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  incrementOptionSelected: {
    backgroundColor: Colors.accent,
  },
  incrementText: {
    color: Colors.text.primary,
    fontSize: 12,
  },
  incrementTextSelected: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
  difficultyOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    minWidth: 70,
    alignItems: 'center',
  },
  difficultyOptionSelected: {
    backgroundColor: Colors.accent,
  },
  difficultyText: {
    color: Colors.text.primary,
    fontSize: 12,
    textAlign: 'center',
  },
  difficultyTextSelected: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
  themeOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  themeOption: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  themeOptionSelected: {
    borderColor: Colors.accent,
    transform: [{ scale: 1.1 }],
  },
  accountInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  accountLabel: {
    fontSize: 14,
    color: Colors.text.secondary,
  },
  accountValue: {
    fontSize: 14,
    color: Colors.text.primary,
    fontWeight: '600',
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 107, 107, 0.2)',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#ff6b6b',
  },
  logoutButtonText: {
    color: '#ff6b6b',
    fontWeight: 'bold',
    fontSize: 15,
  },
  resetButton: {
    backgroundColor: '#ff6b6b',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  resetButtonText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 16,
  },
  spacer: {
    height: 20,
  },
  savedFeedback: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.9)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  savedFeedbackText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
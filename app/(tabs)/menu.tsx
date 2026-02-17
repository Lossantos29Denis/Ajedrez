import { useRouter } from 'expo-router';
import React from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet
} from 'react-native';
import MenuCard from '../../components/MenuCard';
import MenuFooter from '../../components/MenuFooter';
import MenuHeader from '../../components/MenuHeader';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';
import { getMostRecentAIGame, hasSavedGame } from '../../hooks/useGameState';

interface MenuOption {
  id: number;
  name: string;
  description: string;
  icon: string;
  color: string;
  route: string;
}

export default function MainMenu() {
  const router = useRouter();
  const { user } = useAuth();

  React.useEffect(() => {
    console.log('[menu.tsx] Mounted MainMenu (chess menu)');
  }, []);

  const menuOptions: MenuOption[] = [
    { 
      id: 1, 
      name: 'Nueva Partida', 
      description: 'Comienza una nueva partida de ajedrez',
      icon: '♟️',
      color: '#8B4513',
      route: '/(tabs)/game'
    },
    { 
      id: 2, 
      name: 'Contra IA', 
      description: 'Desafía a la inteligencia artificial',
      icon: '🤖',
      color: '#2E8B57',
      route: '/(tabs)/ai-difficulty'
    },
    { 
      id: 3, 
      name: 'Multijugador', 
      description: 'Juega con amigos online',
      icon: '👥',
      color: '#1E90FF',
      route: '/(tabs)/multiplayer'
    },
    { 
      id: 4, 
      name: 'Tutoriales', 
      description: 'Aprende estrategias y tácticas',
      icon: '📚',
      color: '#FF6347',
      route: '/(tabs)/tutorials'
    },
    { 
      id: 5, 
      name: 'Estadísticas', 
      description: 'Revisa tu progreso y logros',
      icon: '📊',
      color: '#9370DB',
      route: '/(tabs)/stats'
    },
    { 
      id: 6, 
      name: 'Configuración', 
      description: 'Personaliza tu experiencia',
      icon: '⚙️',
      color: '#696969',
      route: '/(tabs)/settings'
    },
  ];

  const handleMenuPress = (option: MenuOption) => {
    console.log(`Navegando a: ${option.name}`);
    
    if (option.id === 1) {
      // Nueva Partida (pvp) - si hay partida guardada preguntar antes
      if (hasSavedGame('pvp')) {
        Alert.alert(
          'Partida local guardada',
          'Se encontró una partida local guardada. ¿Quieres continuarla o empezar una nueva?',
          [
            { text: 'Continuar', onPress: () => router.push({ pathname: '/(tabs)/game', params: { skipPrompt: 'true' } }) },
            { text: 'Nueva', style: 'destructive', onPress: () => {
              // Importar deleteGame y borrar la partida guardada
              const { deleteGame } = require('../../hooks/useGameState');
              deleteGame('pvp');
              router.push({ pathname: '/(tabs)/game', params: { skipPrompt: 'true', newGame: 'true' } });
            }}
          ],
          { cancelable: true }
        );
      } else {
        router.push('/(tabs)/game');
      }
    } else if (option.id === 2) {
      // Contra IA - antes de elegir dificultad, preguntar si hay partida AI reciente
      const recent = getMostRecentAIGame();
      if (recent) {
        const diff = recent.aiDifficulty ?? undefined;
        Alert.alert(
          'Partida AI guardada',
          diff ? `Se encontró una partida vs IA en dificultad ${diff}. ¿Quieres continuarla?` : 'Se encontró una partida vs IA guardada. ¿Quieres continuarla?',
          [
            { text: 'No, elegir dificultad', style: 'cancel', onPress: () => router.push('/(tabs)/ai-difficulty') },
            { text: 'Sí, continuar', onPress: () => router.push({ pathname: '/(tabs)/game', params: { vsAI: 'true', difficulty: diff ? diff.toString() : '2', skipPrompt: 'true' } }) }
          ],
          { cancelable: true }
        );
      } else {
        router.push('/(tabs)/ai-difficulty');
      }
    } else if (option.id === 6 ) {
      router.push('/(tabs)/settings');
    } else {
      // Default: try to navigate to the provided route, otherwise show placeholder
      if (option.route) {
        // router.push has a narrow type for routes; cast to any to allow dynamic routes from menuOptions
        router.push(option.route as any);
      } else {
        alert(`Próximamente: ${option.name}`);
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <MenuHeader icon={'♛'} title={'Ajedrez'} subtitle={'El juego de la estrategia'} backgroundColor={'rgba(13, 27, 42, 0.9)'} accentColor={Colors.accent} user={user} />
      {/* Menú de opciones */}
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
            arrow={'♘'}
          />
        ))}
      </ScrollView>
      {/* Footer del menú */}
      <MenuFooter text={'♚ El ajedrez es el gimnasio de la mente ♛'} backgroundColor={'transparent'} />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.accent,
    marginBottom: 5,
    textShadowColor: 'rgba(255, 215, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: Colors.text.secondary,
    fontStyle: 'italic',
  },
  menuContainer: {
    flex: 1,
    padding: 20,
  },
  menuContent: {
    paddingBottom: 20,
  },
  menuCard: {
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
    fontSize: 18,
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
  menuFooter: {
    padding: 20,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  footerText: {
    color: Colors.text.secondary,
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
import { Tabs } from 'expo-router';
import { Colors } from '../../constants/Colors';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.primary,
          borderTopColor: Colors.accent,
          display: 'none',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Game Hub',
        }}
      />
      <Tabs.Screen
        name="menu"
        options={{
          title: 'Menú Ajedrez',
        }}
      />
      <Tabs.Screen
        name="game"
        options={{
          title: 'Ajedrez',
        }}
      />
      <Tabs.Screen
        name="game2048"
        options={{
          title: '2048',
        }}
      />
      <Tabs.Screen
        name="menu2048"
        options={{
          title: 'Menú 2048',
        }}
      />
      <Tabs.Screen
        name="stats2048"
        options={{
          title: 'Estadísticas 2048',
        }}
      />
      <Tabs.Screen
        name="leaderboard2048"
        options={{
          title: 'Leaderboard 2048',
        }}
      />
      <Tabs.Screen
        name="tutorial2048"
        options={{
          title: 'Tutorial 2048',
        }}
      />
    </Tabs>
  );
}
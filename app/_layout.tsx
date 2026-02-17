import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-gesture-handler';
import { Colors } from '../constants/Colors';
import { AuthProvider, useAuth } from '../contexts/AuthContext';

function RootLayoutNav() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const isGameSelection = segments[0] === 'game-selection';
    const isSplash = segments[0] === 'splash';
    const isLogin = segments[0] === 'login';
    const isRegister = segments[0] === 'register';
    const inAuthScreens = isLogin || isRegister;

    // Si está autenticado y en pantallas de login/register, redirigir a game-selection
    if (isAuthenticated && inAuthScreens) {
      console.log('[RootLayout] User authenticated, redirecting to game-selection');
      router.replace('/game-selection');
      return;
    }

    // Si NO está autenticado y NO está en splash ni en auth screens, redirigir a login
    if (!isAuthenticated && !isSplash && !inAuthScreens && !isGameSelection) {
      console.log('[RootLayout] User not authenticated, redirecting to splash');
      router.replace('/splash');
      return;
    }
  }, [isAuthenticated, isLoading, segments]);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.primary },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="splash" options={{ headerShown: false }} />
        <Stack.Screen name="game-selection" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}
/**
 * Punto de entrada principal
 * Redirige al splash personalizado
 */

import { Redirect } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

export default function Index() {
  useEffect(() => {
    // Ocultar el splash de Expo inmediatamente
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  // Redirigir al splash personalizado
  return <Redirect href="/splash" />;
}
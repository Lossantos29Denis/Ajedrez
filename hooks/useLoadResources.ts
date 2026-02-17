import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';

export const useLoadResources = (): boolean => {
  const [isLoadingComplete, setLoadingComplete] = useState(false);

  useEffect(() => {
    const loadResourcesAndDataAsync = async (): Promise<void> => {
      try {
        // Ocultar splash de Expo inmediatamente
        await SplashScreen.hideAsync();
        
        // Carga instantánea
        await Promise.resolve();
        
      } catch (e) {
        console.warn('Error loading resources:', e);
        // Asegurar que el splash se oculte incluso si hay error
        SplashScreen.hideAsync().catch(() => {});
      } finally {
        setLoadingComplete(true);
      }
    };

    loadResourcesAndDataAsync();
  }, []);

  return isLoadingComplete;
};
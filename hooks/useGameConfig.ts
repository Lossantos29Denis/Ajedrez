// hooks/useGameConfig.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { GameConfig, defaultConfig } from '../GameConfig';

const CONFIG_STORAGE_KEY = 'chess_game_config';

// Shared singleton config and listeners so updates propagate across hook instances
let sharedConfig: GameConfig = defaultConfig;
const listeners: Set<(c: GameConfig) => void> = new Set();

export const useGameConfig = () => {
  const [config, setConfig] = useState<GameConfig>(sharedConfig);
  const [isLoading, setIsLoading] = useState(true);

  // Notify this instance when sharedConfig updates
  useEffect(() => {
    const listener = (c: GameConfig) => setConfig(c);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);

  // Load config once into sharedConfig (if AsyncStorage has a value)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const storedConfig = await AsyncStorage.getItem(CONFIG_STORAGE_KEY);
        if (storedConfig) {
          const parsedConfig = JSON.parse(storedConfig);
          sharedConfig = { ...defaultConfig, ...parsedConfig };
        } else {
          sharedConfig = defaultConfig;
        }
      } catch (error) {
        console.error('Error loading config:', error);
        sharedConfig = defaultConfig;
      } finally {
        if (mounted) {
          // update local state and notify listeners
          setConfig(sharedConfig);
          listeners.forEach(l => l(sharedConfig));
          setIsLoading(false);
        }
      }
    })();

    return () => { mounted = false; };
  }, []);

  const saveConfig = useCallback(async (newConfig: GameConfig) => {
    try {
      await AsyncStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(newConfig));
      sharedConfig = newConfig;
      listeners.forEach(l => l(newConfig));
      return true;
    } catch (error) {
      console.error('Error saving config:', error);
      return false;
    }
  }, []);

  const updateConfig = useCallback(async (updates: Partial<GameConfig>) => {
    const newConfig = { ...sharedConfig, ...updates };
    const success = await saveConfig(newConfig);
    return success;
  }, [saveConfig]);

  const resetConfig = useCallback(async () => {
    const success = await saveConfig(defaultConfig);
    return success;
  }, [saveConfig]);

  return {
    config,
    isLoading,
    updateConfig,
    resetConfig,
    saveConfig
  };
};
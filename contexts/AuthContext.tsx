import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

export interface User {
  id?: number;
  player_id: string;
  username: string;
  email?: string;
  rating: number;
  total_games: number;
  wins: number;
  losses: number;
  draws: number;
  win_rate: number;
  created_at: string;
  last_played: string;
  profileImage?: string | null;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, email?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = '@chess_user';
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Cargar usuario del almacenamiento al iniciar - OPTIMIZADO
  useEffect(() => {
    const loadUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
      } catch (error) {
        console.error('Error loading user:', error);
      } finally {
        // Reducir tiempo de carga estableciendo isLoading a false inmediatamente
        setIsLoading(false);
      }
    };
    
    loadUser();
  }, []);

  const login = async (username: string, password: string) => {
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      if (data.success && data.user) {
        // Guardar usuario en AsyncStorage
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
        
        // Guardar token JWT para multijugador
        if (data.token) {
          await AsyncStorage.setItem('authToken', data.token);
          console.log('[AuthContext] JWT token saved for multiplayer');
        }
        
        setUser(data.user);
        
        // Limpiar stats locales del usuario anterior
        try {
          await AsyncStorage.removeItem('@chess_stats');
          await AsyncStorage.removeItem('@chess_matches');
          console.log('[AuthContext] Cleared old stats for user login');
        } catch (err) {
          console.error('[AuthContext] Error clearing old stats:', err);
        }
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const register = async (username: string, password: string, email?: string) => {
    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password, email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      if (data.success && data.user) {
        // Guardar usuario en AsyncStorage
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
        
        // Guardar token JWT para multijugador
        if (data.token) {
          await AsyncStorage.setItem('authToken', data.token);
          console.log('[AuthContext] JWT token saved for multiplayer');
        }
        
        setUser(data.user);
        
        // Limpiar stats locales viejas para que muestre las del nuevo usuario
        try {
          await AsyncStorage.removeItem('@chess_stats');
          await AsyncStorage.removeItem('@chess_matches');
          console.log('[AuthContext] Cleared old stats for new user');
        } catch (err) {
          console.error('[AuthContext] Error clearing old stats:', err);
        }
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      // Limpiar todos los datos del usuario
      await AsyncStorage.multiRemove([
        STORAGE_KEY,
        'authToken',
        '@chess_player_stats',
        '@chess_match_history',
        '@chess_pending_sync',
        '@chess_leaderboard_cache',
        '@chess_stats',
        '@chess_matches',
      ]);
      
      setUser(null);
      console.log('✅ [AuthContext] Logout successful - all data cleared');
    } catch (error) {
      console.error('❌ [AuthContext] Logout error:', error);
      throw error;
    }
  };

  const updateUser = async (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUser));
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

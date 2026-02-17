/**
 * UserProfile Component
 * Reusable component to display user avatar and name
 */

import React from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { User } from '../contexts/AuthContext';

interface UserProfileProps {
  user: User | null;
  size?: number;
  showName?: boolean;
  style?: ViewStyle;
}

export const UserProfile: React.FC<UserProfileProps> = ({ 
  user, 
  size = 40, 
  showName = true,
  style 
}) => {
  if (!user) return null;

  return (
    <View style={[styles.container, style]}>
      {user.profileImage ? (
        <Image 
          source={{ uri: user.profileImage }} 
          style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]} 
        />
      ) : (
        <View style={[styles.avatarPlaceholder, { 
          width: size, 
          height: size, 
          borderRadius: size / 2 
        }]}>
          <Text style={[styles.avatarPlaceholderText, { fontSize: size / 2 }]}>
            {user.username?.charAt(0).toUpperCase() || '👤'}
          </Text>
        </View>
      )}
      {showName && (
        <View style={styles.nameContainer}>
          <Text style={styles.username}>{user.username || 'Usuario'}</Text>
          <Text style={styles.rating}>⭐ {user.rating || 1200}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    borderWidth: 2,
    borderColor: '#4A90E2',
  },
  avatarPlaceholder: {
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#4A90E2',
  },
  avatarPlaceholderText: {
    fontWeight: 'bold',
    color: '#4A90E2',
  },
  nameContainer: {
    marginLeft: 10,
  },
  username: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  rating: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
});

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { UserProfile } from './UserProfile';

interface Props {
  icon?: string;
  title: string;
  subtitle?: string;
  backgroundColor?: string;
  accentColor?: string;
  user?: any;
}

export default function MenuHeader({ icon, title, subtitle, backgroundColor = '#111', accentColor = '#fff', user }: Props) {
  return (
    <View style={[styles.header, { backgroundColor }]}>
      <View style={styles.headerLeft}>
        <Text style={[styles.headerTitle, { color: accentColor }]}>{icon} {title}</Text>
        {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
      </View>
      {user ? <UserProfile user={user} size={45} showName={false} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    padding: 20,
    paddingTop: 60,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(255,255,255,0.08)'
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
    fontStyle: 'italic'
  }
});

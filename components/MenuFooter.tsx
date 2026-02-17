import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface Props {
  text?: string;
  backgroundColor?: string;
}

export default function MenuFooter({ text = '', backgroundColor = 'transparent' }: Props) {
  return (
    <View style={[styles.footer, { backgroundColor }]}> 
      <Text style={styles.footerText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    padding: 16,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)'
  },
  footerText: {
    color: 'rgba(255,255,255,0.75)'
  }
});

import { font, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export function Placeholder({ title, subtitle }: { title: string; subtitle: string }) {
  const t = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: t.bg }]}>
      <Text style={[styles.title, { color: t.text }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: t.textMuted }]}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  title: {
    fontSize: font.size.xl,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: font.size.body,
    textAlign: 'center',
    lineHeight: 22,
  },
});
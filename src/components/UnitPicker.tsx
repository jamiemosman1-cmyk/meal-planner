import { Chip } from '@/src/components/ui';
import { font, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { dimensionLabel, type Unit, type UnitDimension } from '@/src/types/ingredients';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

const ORDER: UnitDimension[] = ['mass', 'volume', 'count'];

export function UnitPicker({
  units,
  value,
  onChange,
}: {
  units: Unit[];
  value: string | null;
  onChange: (code: string | null) => void;
}) {
  const t = useTheme();

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.row}>
        <Chip label="None / to taste" selected={value === null} onPress={() => onChange(null)} />
      </View>

      {ORDER.map((dimension) => {
        const list = units.filter((unit) => unit.dimension === dimension);

        if (!list.length) return null;

        return (
          <View key={dimension} style={{ gap: 6 }}>
            <Text style={[styles.dimLabel, { color: t.textMuted }]}>
              {dimensionLabel[dimension]}
            </Text>

            <View style={styles.row}>
              {list.map((unit) => (
                <Chip
                  key={unit.code}
                  label={unit.code}
                  selected={value === unit.code}
                  onPress={() => onChange(unit.code)}
                />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dimLabel: {
    fontSize: font.size.sm,
    fontWeight: '600',
  },
});
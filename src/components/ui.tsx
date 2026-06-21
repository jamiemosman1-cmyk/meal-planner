import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
    type KeyboardTypeOptions,
    type TextStyle,
    type ViewStyle,
} from 'react-native';

export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const t = useTheme();

  return <View style={[{ flex: 1, backgroundColor: t.bg }, style]}>{children}</View>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const t = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }, style]}>
      {children}
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  busy,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  busy?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const t = useTheme();

  const bg =
    variant === 'primary' ? t.primary : variant === 'danger' ? t.danger : t.surfaceAlt;

  const fg = variant === 'secondary' ? t.text : '#fff';
  const isOff = disabled || busy;

  return (
    <Pressable
      onPress={onPress}
      disabled={isOff}
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' && { borderWidth: 1, borderColor: t.border },
        { backgroundColor: bg, opacity: isOff ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>}
    </Pressable>
  );
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  keyboardType,
  maxLength,
}: {
  label?: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
}) {
  const t = useTheme();

  return (
    <View style={{ gap: 6 }}>
      {label && <Text style={[styles.label, { color: t.textMuted }]}>{label}</Text>}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={t.textMuted}
        multiline={multiline}
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoCapitalize={keyboardType === 'numeric' ? 'none' : 'sentences'}
        style={[
          styles.input,
          { backgroundColor: t.surface, color: t.text, borderColor: t.border },
          multiline && { minHeight: 90, textAlignVertical: 'top' },
        ]}
      />
    </View>
  );
}

export function SegmentedControl<T extends string>(props: {
  label?: string;
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const t = useTheme();

  return (
    <View style={{ gap: 6 }}>
      {props.label && <Text style={[styles.label, { color: t.textMuted }]}>{props.label}</Text>}

      <View style={[styles.segment, { borderColor: t.border, backgroundColor: t.surfaceAlt }]}>
        {props.options.map((opt) => {
          const active = opt.value === props.value;

          return (
            <Pressable
              key={opt.value}
              onPress={() => props.onChange(opt.value)}
              style={[styles.segmentItem, active && { backgroundColor: t.primary }]}
            >
              <Text
                style={{
                  color: active ? '#fff' : t.text,
                  fontWeight: active ? '600' : '400',
                  fontSize: font.size.sm,
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Chip({
  label,
  colour,
  selected,
  onPress,
}: {
  label: string;
  colour?: string | null;
  selected?: boolean;
  onPress?: () => void;
}) {
  const t = useTheme();
  const dot = colour ?? undefined;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[
        styles.chip,
        {
          borderColor: selected ? t.primary : t.border,
          backgroundColor: selected ? t.primary : t.surface,
        },
      ]}
    >
      {dot && <View style={[styles.chipDot, { backgroundColor: dot }]} />}
      <Text style={{ color: selected ? '#fff' : t.text, fontSize: font.size.sm }}>{label}</Text>
    </Pressable>
  );
}

export function Stars({
  value,
  onChange,
  size = 22,
}: {
  value: number;
  onChange?: (n: number) => void;
  size?: number;
}) {
  const t = useTheme();

  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} disabled={!onChange} onPress={() => onChange?.(n)} hitSlop={6}>
          <Ionicons
            name={n <= value ? 'star' : 'star-outline'}
            size={size}
            color={n <= value ? '#f59e0b' : t.textMuted}
          />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  button: {
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  buttonText: {
    fontSize: font.size.body,
    fontWeight: '600',
  } as TextStyle,
  label: {
    fontSize: font.size.sm,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: font.size.body,
  },
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
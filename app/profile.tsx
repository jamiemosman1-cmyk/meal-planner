import { useMyProfile, useUpdateProfile } from '@/src/api/profile';
import { Button, Card, TextField } from '@/src/components/ui';
import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

const PRESETS = [
  '#14b8a6',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#3b82f6',
  '#22c55e',
  '#ec4899',
  '#64748b',
];

const DEFAULT_COLOUR = '#64748b';

export default function ProfileScreen() {
  const t = useTheme();
  const { data: profile, isLoading } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const [name, setName] = useState('');
  const [colour, setColour] = useState(DEFAULT_COLOUR);

  const prefilled = useRef(false);

  useEffect(() => {
    if (profile && !prefilled.current) {
      prefilled.current = true;
      setName(profile.displayName ?? '');
      setColour(profile.colour ?? DEFAULT_COLOUR);
    }
  }, [profile]);

  const hexValid = HEX_RE.test(colour.trim());
  const nameValid = name.trim().length > 0;
  const canSave = nameValid && hexValid && !updateProfile.isPending;

  const onSave = () => {
    if (!nameValid) {
      return Alert.alert('Display name required', 'Please enter a display name.');
    }

    if (!hexValid) {
      return Alert.alert('Invalid colour', 'Use a hex code like #14b8a6 (# plus 6 digits).');
    }

    updateProfile.mutate(
      {
        displayName: name.trim(),
        colour: colour.trim().toLowerCase(),
      },
      {
        onSuccess: () => router.back(),
        onError: (e: any) => Alert.alert('Save failed', e.message ?? String(e)),
      }
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: t.bg }]}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
        <Card>
          <Text style={[styles.sectionLabel, { color: t.textMuted }]}>Preview</Text>

          <View style={styles.previewRow}>
            <View
              style={[
                styles.previewSwatch,
                {
                  backgroundColor: hexValid ? colour.trim() : t.surfaceAlt,
                  borderColor: t.border,
                },
              ]}
            >
              {!hexValid && <Ionicons name="help" size={18} color={t.textMuted} />}
            </View>

            <Text style={[styles.previewName, { color: t.text }]} numberOfLines={1}>
              {name.trim() || 'Your name'}
            </Text>
          </View>
        </Card>

        <TextField
          label="Display name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Jamie"
          maxLength={40}
        />

        <View style={{ gap: 6 }}>
          <Text style={[styles.sectionLabel, { color: t.textMuted }]}>Colour</Text>

          <View style={styles.hexRow}>
            <View
              style={[
                styles.inlineSwatch,
                {
                  backgroundColor: hexValid ? colour.trim() : t.surfaceAlt,
                  borderColor: t.border,
                },
              ]}
            />

            <View style={{ flex: 1 }}>
              <TextField
                value={colour}
                onChangeText={setColour}
                placeholder="#14b8a6"
                maxLength={7}
              />
            </View>
          </View>

          {!hexValid && colour.trim().length > 0 && (
            <Text style={{ color: t.danger, fontSize: font.size.sm }}>
              Use # plus 6 hex digits, e.g. #14b8a6.
            </Text>
          )}
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[styles.sectionLabel, { color: t.textMuted }]}>Presets</Text>

          <View style={styles.presetRow}>
            {PRESETS.map((preset) => {
              const selected = colour.trim().toLowerCase() === preset;

              return (
                <Pressable
                  key={preset}
                  onPress={() => setColour(preset)}
                  style={[
                    styles.preset,
                    {
                      backgroundColor: preset,
                      borderColor: selected ? t.text : 'transparent',
                    },
                  ]}
                >
                  {selected && <Ionicons name="checkmark" size={16} color="#fff" />}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm }}>
          <Button label="Cancel" variant="secondary" style={{ flex: 1 }} onPress={() => router.back()} />

          <Button
            label="Save"
            style={{ flex: 1 }}
            busy={updateProfile.isPending}
            disabled={!canSave}
            onPress={onSave}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontSize: font.size.sm,
    fontWeight: '600',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  previewSwatch: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewName: {
    fontSize: font.size.lg,
    fontWeight: '700',
    flex: 1,
  },
  hexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  inlineSwatch: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  preset: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
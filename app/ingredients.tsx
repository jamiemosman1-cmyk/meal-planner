import { useCreateIngredient, useIngredients, useUpdateIngredient } from '@/src/api/ingredients';
import {
    CategorySelector,
    CheckToggle,
    DuplicateWarning,
} from '@/src/components/RecipeIngredientsEditor';
import { Button, Screen, TextField } from '@/src/components/ui';
import { useRefreshOnFocus } from '@/src/hooks/useRefreshOnFocus';
import { findSimilarIngredients, type SimilarMatch } from '@/src/lib/similarity';
import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import {
    INGREDIENT_CATEGORIES,
    categoryLabel,
    type IngredientCategory,
    type IngredientWithAliases,
} from '@/src/types/ingredients';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

export default function IngredientsScreen() {
  const t = useTheme();
  const { data: ingredients, isLoading, isRefetching, refetch } = useIngredients();
  const createIngredient = useCreateIngredient();
  const updateIngredient = useUpdateIngredient();

  useRefreshOnFocus(refetch);

  const [mode, setMode] = useState<'create' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<IngredientCategory | null>(null);
  const [pantry, setPantry] = useState(false);
  const [pendingMatches, setPendingMatches] = useState<SimilarMatch[] | null>(null);

  const close = () => {
    setMode(null);
    setPendingMatches(null);
  };

  const openCreate = () => {
    setMode('create');
    setEditingId(null);
    setName('');
    setCategory(null);
    setPantry(false);
    setPendingMatches(null);
  };

  const openEdit = (ingredient: IngredientWithAliases) => {
    setMode('edit');
    setEditingId(ingredient.id);
    setName(ingredient.name);
    setCategory(ingredient.category);
    setPantry(ingredient.isPantryStaple);
    setPendingMatches(null);
  };

  const doCreate = () => {
    createIngredient.mutate(
      { name, category, isPantryStaple: pantry },
      {
        onSuccess: close,
        onError: (error: any) => Alert.alert('Create failed', error.message ?? String(error)),
      }
    );
  };

  const attemptCreate = () => {
    if (!name.trim()) return Alert.alert('Name required');

    const matches = findSimilarIngredients(name, ingredients ?? []);

    if (matches.length) {
      setPendingMatches(matches);
      return;
    }

    doCreate();
  };

  const saveEdit = () => {
    if (!name.trim()) return Alert.alert('Name required');

    updateIngredient.mutate(
      {
        id: editingId!,
        name,
        category,
        isPantryStaple: pantry,
      },
      {
        onSuccess: close,
        onError: (error: any) => Alert.alert('Save failed', error.message ?? String(error)),
      }
    );
  };

  const sections = useMemo(() => {
    const map = new Map<string, IngredientWithAliases[]>();

    for (const ingredient of ingredients ?? []) {
      const key = ingredient.category ?? 'uncategorised';
      const existing = map.get(key) ?? [];

      if (!map.has(key)) map.set(key, existing);

      existing.push(ingredient);
    }

    const output: { key: string; title: string; items: IngredientWithAliases[] }[] = [];

    for (const categoryKey of INGREDIENT_CATEGORIES) {
      if (map.has(categoryKey)) {
        output.push({
          key: categoryKey,
          title: categoryLabel[categoryKey],
          items: map.get(categoryKey)!,
        });
      }
    }

    if (map.has('uncategorised')) {
      output.push({
        key: 'uncategorised',
        title: 'Uncategorised',
        items: map.get('uncategorised')!,
      });
    }

    return output;
  }, [ingredients]);

  const busy = createIngredient.isPending || updateIngredient.isPending;

  return (
    <Screen>
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: 96 }}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={t.text} />
          }
        >
          <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
            Shared ingredient list. Pantry staples can be excluded from the grocery list in a later
            phase.
          </Text>

          {sections.length === 0 && (
            <Text style={{ color: t.textMuted }}>No ingredients yet. Tap + to add one.</Text>
          )}

          {sections.map((section) => (
            <View key={section.key} style={{ gap: spacing.sm }}>
              <Text style={[styles.sectionTitle, { color: t.text }]}>{section.title}</Text>

              {section.items.map((ingredient) => (
                <Pressable
                  key={ingredient.id}
                  onPress={() => openEdit(ingredient)}
                  style={[
                    styles.row,
                    { borderColor: t.border, backgroundColor: t.surface },
                  ]}
                >
                  <Text style={{ color: t.text, fontWeight: '600', flex: 1 }}>
                    {ingredient.name}
                  </Text>

                  {ingredient.isPantryStaple && (
                    <View style={[styles.badge, { borderColor: t.border }]}>
                      <Text style={{ color: t.textMuted, fontSize: 11 }}>pantry</Text>
                    </View>
                  )}

                  <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
                </Pressable>
              ))}
            </View>
          ))}
        </ScrollView>
      )}

      <Pressable onPress={openCreate} style={[styles.fab, { backgroundColor: t.primary }]}>
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>

      <Modal visible={mode !== null} animationType="slide" onRequestClose={close}>
        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: t.bg }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modalHeader, { borderColor: t.border, backgroundColor: t.surface }]}>
            <Text style={{ color: t.text, fontSize: font.size.lg, fontWeight: '700' }}>
              {mode === 'edit' ? 'Edit ingredient' : 'New ingredient'}
            </Text>

            <Pressable onPress={close} hitSlop={8}>
              <Ionicons name="close" size={26} color={t.text} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
            keyboardShouldPersistTaps="handled"
          >
            {pendingMatches ? (
              <DuplicateWarning
                matches={pendingMatches}
                onUseExisting={(ingredient) => openEdit(ingredient)}
                onCreateAnyway={doCreate}
              />
            ) : (
              <>
                <TextField label="Name" value={name} onChangeText={setName} placeholder="e.g. Tofu" />

                <Text style={[styles.label, { color: t.textMuted }]}>Category</Text>
                <CategorySelector value={category} onChange={setCategory} />

                <CheckToggle value={pantry} onChange={setPantry} label="Pantry staple" />

                <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm }}>
                  <Button label="Cancel" variant="secondary" style={{ flex: 1 }} onPress={close} />

                  <Button
                    label={mode === 'edit' ? 'Save' : 'Create'}
                    style={{ flex: 1 }}
                    busy={busy}
                    onPress={mode === 'edit' ? saveEdit : attemptCreate}
                  />
                </View>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: font.size.lg, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  badge: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    paddingTop: 52,
    borderBottomWidth: 1,
  },
  label: { fontSize: font.size.sm, fontWeight: '600' },
});
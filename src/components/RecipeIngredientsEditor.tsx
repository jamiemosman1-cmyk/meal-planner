import { useCreateIngredient, useIngredients, useUnits } from '@/src/api/ingredients';
import { Button, Card, Chip, TextField } from '@/src/components/ui';
import { UnitPicker } from '@/src/components/UnitPicker';
import { findSimilarIngredients, normalise, type SimilarMatch } from '@/src/lib/similarity';
import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import {
    INGREDIENT_CATEGORIES,
    categoryLabel,
    type IngredientCategory,
    type IngredientWithAliases,
} from '@/src/types/ingredients';
import type { RecipeIngredientInput } from '@/src/types/recipes';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

const parseAmount = (value: string): number | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const number = Number(trimmed);
  return Number.isFinite(number) ? number : null;
};

type Step = 'search' | 'duplicateWarn' | 'newIngredient' | 'quantity';

export function CategorySelector({
  value,
  onChange,
}: {
  value: IngredientCategory | null;
  onChange: (category: IngredientCategory) => void;
}) {
  return (
    <View style={styles.chipWrap}>
      {INGREDIENT_CATEGORIES.map((category) => (
        <Chip
          key={category}
          label={categoryLabel[category]}
          selected={value === category}
          onPress={() => onChange(category)}
        />
      ))}
    </View>
  );
}

export function CheckToggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  const t = useTheme();

  return (
    <Pressable onPress={() => onChange(!value)} style={styles.toggleRow}>
      <Ionicons
        name={value ? 'checkbox' : 'square-outline'}
        size={22}
        color={value ? t.success : t.textMuted}
      />
      <Text style={{ color: t.text }}>{label}</Text>
    </Pressable>
  );
}

export function DuplicateWarning({
  matches,
  onUseExisting,
  onCreateAnyway,
}: {
  matches: SimilarMatch[];
  onUseExisting: (ingredient: IngredientWithAliases) => void;
  onCreateAnyway: () => void;
}) {
  const t = useTheme();

  return (
    <View style={{ gap: spacing.md }}>
      <View style={[styles.warnBox, { borderColor: t.danger, backgroundColor: t.surface }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="alert-circle-outline" size={20} color={t.danger} />
          <Text style={{ color: t.text, fontWeight: '700' }}>
            Similar ingredients already exist
          </Text>
        </View>

        <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
          Re-use one to keep the shared list clean, or create a new ingredient anyway.
        </Text>

        {matches.map((match) => (
          <Pressable
            key={match.ingredient.id}
            onPress={() => onUseExisting(match.ingredient)}
            style={[styles.matchRow, { borderColor: t.border, backgroundColor: t.surfaceAlt }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontWeight: '600' }}>{match.ingredient.name}</Text>

              {match.matchedOn !== match.ingredient.name && (
                <Text style={{ color: t.textMuted, fontSize: 11 }}>
                  matched on “{match.matchedOn}”
                </Text>
              )}
            </View>

            <Text style={{ color: t.primary, fontWeight: '600' }}>Use</Text>
          </Pressable>
        ))}
      </View>

      <Button label="Create new anyway" variant="secondary" onPress={onCreateAnyway} />
    </View>
  );
}

export function RecipeIngredientsEditor({
  value,
  onChange,
}: {
  value: RecipeIngredientInput[];
  onChange: (rows: RecipeIngredientInput[]) => void;
}) {
  const t = useTheme();
  const { data: ingredients } = useIngredients();
  const { data: units } = useUnits();
  const createIngredient = useCreateIngredient();

  const unitByCode = useMemo(
    () => Object.fromEntries((units ?? []).map((unit) => [unit.code, unit])),
    [units]
  );

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>('search');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<IngredientCategory | null>(null);
  const [newPantry, setNewPantry] = useState(false);
  const [matches, setMatches] = useState<SimilarMatch[]>([]);

  const [amount, setAmount] = useState('');
  const [unitCode, setUnitCode] = useState<string | null>(null);
  const [optional, setOptional] = useState(false);
  const [notes, setNotes] = useState('');

  const resetQuantity = () => {
    setAmount('');
    setUnitCode(null);
    setOptional(false);
    setNotes('');
  };

  const openAdd = () => {
    setEditingIndex(null);
    setSearch('');
    setSelected(null);
    setNewName('');
    setNewCategory(null);
    setNewPantry(false);
    setMatches([]);
    resetQuantity();
    setStep('search');
    setOpen(true);
  };

  const openEditRow = (index: number) => {
    const row = value[index];

    setEditingIndex(index);
    setSelected({ id: row.ingredientId, name: row.name });
    setAmount(row.amount != null ? String(row.amount) : '');
    setUnitCode(row.unitCode);
    setOptional(row.isOptional);
    setNotes(row.notes ?? '');
    setStep('quantity');
    setOpen(true);
  };

  const pickIngredient = (ingredient: { id: string; name: string }) => {
    setSelected({ id: ingredient.id, name: ingredient.name });
    resetQuantity();
    setStep('quantity');
  };

  const startCreate = () => {
    const name = search.trim();
    if (!name) return;

    setNewName(name);
    setNewCategory(null);
    setNewPantry(false);

    const found = findSimilarIngredients(name, ingredients ?? []);

    if (found.length) {
      setMatches(found);
      setStep('duplicateWarn');
    } else {
      setStep('newIngredient');
    }
  };

  const submitNewIngredient = () => {
    if (!newName.trim()) return Alert.alert('Name required');

    createIngredient.mutate(
      {
        name: newName,
        category: newCategory,
        isPantryStaple: newPantry,
      },
      {
        onSuccess: (created) => pickIngredient({ id: created.id, name: created.name }),
        onError: (error: any) =>
          Alert.alert('Could not create ingredient', error.message ?? String(error)),
      }
    );
  };

  const commitRow = () => {
    if (!selected) return;

    const row: RecipeIngredientInput = {
      ingredientId: selected.id,
      name: selected.name,
      amount: parseAmount(amount),
      unitCode,
      isOptional: optional,
      notes: notes.trim() || null,
    };

    if (editingIndex != null) {
      const next = value.slice();
      next[editingIndex] = row;
      onChange(next);
    } else {
      onChange([...value, row]);
    }

    setOpen(false);
  };

  const removeRow = (index: number) => {
    onChange(value.filter((_, itemIndex) => itemIndex !== index));
  };

  const query = search.trim().toLowerCase();
  const filtered = (ingredients ?? []).filter(
    (ingredient) => !query || ingredient.name.toLowerCase().includes(query)
  );
  const exactExists = (ingredients ?? []).some(
    (ingredient) => normalise(ingredient.name) === normalise(search)
  );
  const showCreate = query.length > 0 && !exactExists;

  return (
    <View style={{ gap: spacing.sm }}>
      {value.length === 0 ? (
        <Text style={{ color: t.textMuted }}>No ingredients yet.</Text>
      ) : (
        value.map((row, index) => (
          <View
            key={`${row.ingredientId}-${index}`}
            style={[styles.rowItem, { borderColor: t.border, backgroundColor: t.surface }]}
          >
            <Pressable style={{ flex: 1 }} onPress={() => openEditRow(index)}>
              <Text style={{ color: t.text, fontWeight: '600' }}>
                {row.name}
                {row.isOptional ? ' (optional)' : ''}
              </Text>

              <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
                {row.amount != null ? row.amount : '—'}{' '}
                {row.unitCode ? unitByCode[row.unitCode]?.code ?? row.unitCode : ''}
                {row.notes ? ` · ${row.notes}` : ''}
              </Text>
            </Pressable>

            <Pressable onPress={() => removeRow(index)} hitSlop={8}>
              <Ionicons name="close-circle" size={22} color={t.textMuted} />
            </Pressable>
          </View>
        ))
      )}

      <Button label="+ Add ingredient" variant="secondary" onPress={openAdd} />

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: t.bg }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modalHeader, { borderColor: t.border, backgroundColor: t.surface }]}>
            <Text style={{ color: t.text, fontSize: font.size.lg, fontWeight: '700' }}>
              {step === 'search' && 'Add ingredient'}
              {step === 'duplicateWarn' && 'Similar found'}
              {step === 'newIngredient' && 'New ingredient'}
              {step === 'quantity' && (editingIndex != null ? 'Edit ingredient' : 'Quantity')}
            </Text>

            <Pressable onPress={() => setOpen(false)} hitSlop={8}>
              <Ionicons name="close" size={26} color={t.text} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
            keyboardShouldPersistTaps="handled"
          >
            {step === 'search' && (
              <>
                <TextField
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search or type a new ingredient…"
                />

                {filtered.map((ingredient) => (
                  <Pressable
                    key={ingredient.id}
                    onPress={() => pickIngredient(ingredient)}
                    style={[styles.pickRow, { borderColor: t.border, backgroundColor: t.surface }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: t.text, fontWeight: '600' }}>{ingredient.name}</Text>
                      <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
                        {ingredient.category ? categoryLabel[ingredient.category] : 'Uncategorised'}
                        {ingredient.isPantryStaple ? ' · pantry' : ''}
                      </Text>
                    </View>

                    <Ionicons name="add-circle-outline" size={22} color={t.primary} />
                  </Pressable>
                ))}

                {showCreate && (
                  <Pressable
                    onPress={startCreate}
                    style={[styles.createRow, { borderColor: t.primary }]}
                  >
                    <Ionicons name="add" size={20} color={t.primary} />
                    <Text style={{ color: t.primary, fontWeight: '600' }}>
                      Create “{search.trim()}”
                    </Text>
                  </Pressable>
                )}

                {filtered.length === 0 && !showCreate && (
                  <Text style={{ color: t.textMuted }}>Type a name to create an ingredient.</Text>
                )}
              </>
            )}

            {step === 'duplicateWarn' && (
              <DuplicateWarning
                matches={matches}
                onUseExisting={(ingredient) =>
                  pickIngredient({ id: ingredient.id, name: ingredient.name })
                }
                onCreateAnyway={() => setStep('newIngredient')}
              />
            )}

            {step === 'newIngredient' && (
              <>
                <TextField label="Name" value={newName} onChangeText={setNewName} />

                <Text style={[styles.label, { color: t.textMuted }]}>Category</Text>
                <CategorySelector value={newCategory} onChange={setNewCategory} />

                <CheckToggle value={newPantry} onChange={setNewPantry} label="Pantry staple" />

                <Button
                  label="Create & continue"
                  busy={createIngredient.isPending}
                  onPress={submitNewIngredient}
                />
              </>
            )}

            {step === 'quantity' && selected && (
              <>
                <Card>
                  <Text style={{ color: t.text, fontSize: font.size.lg, fontWeight: '700' }}>
                    {selected.name}
                  </Text>
                </Card>

                <TextField
                  label="Amount"
                  value={amount}
                  onChangeText={setAmount}
                  placeholder="e.g. 200 (blank = to taste)"
                  keyboardType="numeric"
                />

                <Text style={[styles.label, { color: t.textMuted }]}>Unit</Text>
                <UnitPicker units={units ?? []} value={unitCode} onChange={setUnitCode} />

                <CheckToggle value={optional} onChange={setOptional} label="Optional ingredient" />

                <TextField
                  label="Notes"
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="e.g. diced, to taste"
                />

                <Button
                  label={editingIndex != null ? 'Save ingredient' : 'Add to recipe'}
                  onPress={commitRow}
                />
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  createRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    padding: spacing.md,
    justifyContent: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    paddingTop: 52,
    borderBottomWidth: 1,
  },
  label: {
    fontSize: font.size.sm,
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  warnBox: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
});
import {
    useAddManualGroceryItem,
    useDeleteManualGroceryItem,
    useGroceryWeek,
    useToggleGeneratedGroceryItem,
    useToggleManualGroceryItem,
} from '@/src/api/grocery';
import { Button, Card, Chip, Screen, TextField } from '@/src/components/ui';
import { useRefreshOnFocus } from '@/src/hooks/useRefreshOnFocus';
import {
    addWeeks,
    formatWeekRange,
    startOfMondayWeek,
    toDateKey,
} from '@/src/lib/dates';
import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import {
    groceryCategoryLabel,
    type GeneratedGroceryItem,
    type GroceryBreakdownLine,
    type GroceryItem,
    type ManualGroceryItem,
} from '@/src/types/grocery';
import {
    INGREDIENT_CATEGORIES,
    categoryLabel,
    type IngredientCategory,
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

export default function GroceryScreen() {
  const t = useTheme();

  const [weekStart, setWeekStart] = useState(() => startOfMondayWeek(new Date()));
  const weekStartDate = toDateKey(weekStart);

  const { data: items, isLoading, isRefetching, refetch } = useGroceryWeek(weekStartDate);
  const toggleGenerated = useToggleGeneratedGroceryItem();
  const toggleManual = useToggleManualGroceryItem();
  const deleteManual = useDeleteManualGroceryItem();
  const addManual = useAddManualGroceryItem();

  useRefreshOnFocus(refetch);

  const [showPantry, setShowPantry] = useState(false);
  const [selectedGenerated, setSelectedGenerated] = useState<GeneratedGroceryItem | null>(null);

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualCategory, setManualCategory] = useState<IngredientCategory | null>(null);

  const visibleItems = useMemo(() => {
    return (items ?? []).filter((item) => {
      if (item.source === 'manual') return true;
      if (showPantry) return true;

      return !item.isPantryStaple;
    });
  }, [items, showPantry]);

  const grouped = useMemo(() => {
    const map = new Map<string, GroceryItem[]>();

    for (const item of visibleItems) {
      const key = item.category ?? 'uncategorised';
      const list = map.get(key) ?? [];

      if (!map.has(key)) map.set(key, list);
      list.push(item);
    }

    const groups: { key: string; title: string; items: GroceryItem[] }[] = [];

    for (const category of INGREDIENT_CATEGORIES) {
      if (map.has(category)) {
        groups.push({
          key: category,
          title: groceryCategoryLabel[category],
          items: map.get(category)!,
        });
      }
    }

    if (map.has('uncategorised')) {
      groups.push({
        key: 'uncategorised',
        title: groceryCategoryLabel.uncategorised,
        items: map.get('uncategorised')!,
      });
    }

    return groups;
  }, [visibleItems]);

  const addManualItem = () => {
    const name = manualName.trim();

    if (!name) {
      Alert.alert('Name required', 'Enter a grocery item name.');
      return;
    }

    addManual.mutate(
      {
        weekStartDate,
        name,
        category: manualCategory,
      },
      {
        onSuccess: () => {
          setManualName('');
          setManualCategory(null);
          setManualModalOpen(false);
        },
        onError: (error: any) => Alert.alert('Add failed', error.message ?? String(error)),
      }
    );
  };

  const confirmDeleteManual = (item: ManualGroceryItem) => {
    Alert.alert('Delete manual item?', item.name, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          deleteManual.mutate(
            { id: item.id, weekStartDate },
            {
              onError: (error: any) =>
                Alert.alert('Delete failed', error.message ?? String(error)),
            }
          ),
      },
    ]);
  };

  const busy =
    toggleGenerated.isPending ||
    toggleManual.isPending ||
    deleteManual.isPending ||
    addManual.isPending;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={t.text} />
        }
      >
        <View style={[styles.weekBar, { backgroundColor: t.surface, borderColor: t.border }]}>
          <Pressable onPress={() => setWeekStart((current) => addWeeks(current, -1))} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color={t.text} />
          </Pressable>

          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={[styles.weekTitle, { color: t.text }]}>Grocery</Text>
            <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
              {formatWeekRange(weekStart)}
            </Text>
          </View>

          <Pressable onPress={() => setWeekStart((current) => addWeeks(current, 1))} hitSlop={8}>
            <Ionicons name="chevron-forward" size={24} color={t.text} />
          </Pressable>
        </View>

        <Card>
          <CheckRow
            value={showPantry}
            onChange={setShowPantry}
            label="Show pantry staples"
          />

          <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
            Generated items come from planned recipe ingredients. Tap an ingredient to see the
            recipe-by-recipe breakdown.
          </Text>
        </Card>

        <Button
          label="+ Add manual item"
          variant="secondary"
          onPress={() => setManualModalOpen(true)}
        />

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator />
          </View>
        ) : grouped.length === 0 ? (
          <Card>
            <Text style={{ color: t.textMuted }}>
              No grocery items yet. Add recipe meals to the Weekly Plan, or add a manual item.
            </Text>
          </Card>
        ) : (
          grouped.map((group) => (
            <Card key={group.key}>
              <Text style={[styles.sectionTitle, { color: t.text }]}>{group.title}</Text>

              <View style={{ gap: spacing.sm }}>
                {group.items.map((item) =>
                  item.source === 'generated' ? (
                    <GeneratedItemRow
                      key={item.key}
                      item={item}
                      disabled={busy}
                      onOpen={() => setSelectedGenerated(item)}
                      onToggle={() =>
                        toggleGenerated.mutate(
                          {
                            weekStartDate,
                            ingredientId: item.ingredientId,
                            name: item.name,
                            category: item.category,
                            checked: !item.checked,
                          },
                          {
                            onError: (error: any) =>
                              Alert.alert('Update failed', error.message ?? String(error)),
                          }
                        )
                      }
                    />
                  ) : (
                    <ManualItemRow
                      key={item.key}
                      item={item}
                      disabled={busy}
                      onToggle={() =>
                        toggleManual.mutate(
                          {
                            id: item.id,
                            weekStartDate,
                            checked: !item.checked,
                          },
                          {
                            onError: (error: any) =>
                              Alert.alert('Update failed', error.message ?? String(error)),
                          }
                        )
                      }
                      onDelete={() => confirmDeleteManual(item)}
                    />
                  )
                )}
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Modal
        visible={!!selectedGenerated}
        animationType="slide"
        onRequestClose={() => setSelectedGenerated(null)}
      >
        <Screen>
          <View style={[styles.modalHeader, { borderColor: t.border, backgroundColor: t.surface }]}>
            <Text style={{ color: t.text, fontSize: font.size.lg, fontWeight: '700' }}>
              {selectedGenerated?.name ?? 'Ingredient'}
            </Text>

            <Pressable onPress={() => setSelectedGenerated(null)} hitSlop={8}>
              <Ionicons name="close" size={26} color={t.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
            {selectedGenerated?.isPantryStaple && (
              <Card>
                <Text style={{ color: t.textMuted }}>Pantry staple</Text>
              </Card>
            )}

            <Card>
              <Text style={[styles.sectionTitle, { color: t.text }]}>Needed for</Text>

              <View style={{ gap: spacing.sm }}>
                {(selectedGenerated?.breakdown ?? []).map((line, index) => (
                  <BreakdownLine key={`${line.planItemId}-${index}`} line={line} />
                ))}
              </View>
            </Card>
          </ScrollView>
        </Screen>
      </Modal>

      <Modal
        visible={manualModalOpen}
        animationType="slide"
        onRequestClose={() => setManualModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: t.bg }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modalHeader, { borderColor: t.border, backgroundColor: t.surface }]}>
            <Text style={{ color: t.text, fontSize: font.size.lg, fontWeight: '700' }}>
              Add manual item
            </Text>

            <Pressable onPress={() => setManualModalOpen(false)} hitSlop={8}>
              <Ionicons name="close" size={26} color={t.text} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
            keyboardShouldPersistTaps="handled"
          >
            <TextField
              label="Item name"
              value={manualName}
              onChangeText={setManualName}
              placeholder="e.g. Paper towel, Coke Zero"
            />

            <Text style={[styles.label, { color: t.textMuted }]}>Category</Text>

            <View style={styles.chipWrap}>
              <Chip
                label="Uncategorised"
                selected={manualCategory === null}
                onPress={() => setManualCategory(null)}
              />

              {INGREDIENT_CATEGORIES.map((category) => (
                <Chip
                  key={category}
                  label={categoryLabel[category]}
                  selected={manualCategory === category}
                  onPress={() => setManualCategory(category)}
                />
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Button
                label="Cancel"
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => setManualModalOpen(false)}
              />

              <Button
                label="Add"
                style={{ flex: 1 }}
                busy={addManual.isPending}
                onPress={addManualItem}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

function GeneratedItemRow({
  item,
  disabled,
  onToggle,
  onOpen,
}: {
  item: GeneratedGroceryItem;
  disabled: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const t = useTheme();

  return (
    <View style={[styles.rowCard, { borderColor: t.border, backgroundColor: t.surfaceAlt }]}>
      <Pressable onPress={onToggle} disabled={disabled} hitSlop={8}>
        <Ionicons
          name={item.checked ? 'checkbox' : 'square-outline'}
          size={24}
          color={item.checked ? t.success : t.textMuted}
        />
      </Pressable>

      <Pressable onPress={onOpen} style={{ flex: 1 }}>
        <Text
          style={[
            styles.itemName,
            { color: t.text },
            item.checked && { textDecorationLine: 'line-through', color: t.textMuted },
          ]}
        >
          {item.name}
        </Text>

        <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
          {item.breakdown.length} recipe line{item.breakdown.length === 1 ? '' : 's'}
          {item.isPantryStaple ? ' · pantry' : ''}
        </Text>
      </Pressable>

      <Pressable onPress={onOpen} hitSlop={8}>
        <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
      </Pressable>
    </View>
  );
}

function ManualItemRow({
  item,
  disabled,
  onToggle,
  onDelete,
}: {
  item: ManualGroceryItem;
  disabled: boolean;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const t = useTheme();

  return (
    <View style={[styles.rowCard, { borderColor: t.border, backgroundColor: t.surfaceAlt }]}>
      <Pressable onPress={onToggle} disabled={disabled} hitSlop={8}>
        <Ionicons
          name={item.checked ? 'checkbox' : 'square-outline'}
          size={24}
          color={item.checked ? t.success : t.textMuted}
        />
      </Pressable>

      <View style={{ flex: 1 }}>
        <Text
          style={[
            styles.itemName,
            { color: t.text },
            item.checked && { textDecorationLine: 'line-through', color: t.textMuted },
          ]}
        >
          {item.name}
        </Text>

        <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>Manual item</Text>
      </View>

      <Pressable onPress={onDelete} hitSlop={8}>
        <Ionicons name="trash-outline" size={20} color={t.danger} />
      </Pressable>
    </View>
  );
}

function BreakdownLine({ line }: { line: GroceryBreakdownLine }) {
  const t = useTheme();

  return (
    <View style={[styles.breakdownRow, { borderColor: t.border }]}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: t.text, fontWeight: '700' }}>{line.recipeName}</Text>

        <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
          Planned: {line.plannedServings} serving{line.plannedServings === 1 ? '' : 's'} · Recipe
          serves {line.recipeServings}
        </Text>

        <Text style={{ color: t.text }}>
          Needed: {formatAmount(line.scaledAmount, line.unitCode ?? line.unitLabel)}
          {line.isOptional ? ' · optional' : ''}
          {line.notes ? ` · ${line.notes}` : ''}
        </Text>

        {line.amount != null && line.scaledAmount !== line.amount && (
          <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
            Base recipe amount: {formatAmount(line.amount, line.unitCode ?? line.unitLabel)}
          </Text>
        )}
      </View>
    </View>
  );
}

function CheckRow({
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
    <Pressable onPress={() => onChange(!value)} style={styles.checkRow}>
      <Ionicons
        name={value ? 'checkbox' : 'square-outline'}
        size={22}
        color={value ? t.success : t.textMuted}
      />
      <Text style={{ color: t.text }}>{label}</Text>
    </Pressable>
  );
}

function formatAmount(amount: number | null, unit: string | null | undefined) {
  if (amount == null) return 'as needed';

  const display = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);

  return unit ? `${display} ${unit}` : display;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  weekBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  weekTitle: {
    fontSize: font.size.lg,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: font.size.lg,
    fontWeight: '700',
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  itemName: {
    fontSize: font.size.body,
    fontWeight: '700',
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
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  breakdownRow: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
});
import {
    useCreatePlanItem,
    useDeletePlanItem,
    usePlanMembers,
    usePlanWeek,
    useToggleWeeklyPlanComplete,
    useUpdatePlanItem,
    useWeeklyPlanStatus,
    type PlanMember,
} from '@/src/api/plans';
import { useRecipes, useTags } from '@/src/api/recipes';
import { RecipePickerModal } from '@/src/components/RecipePickerModal';
import { Button, Card, Chip, Screen, SegmentedControl, TextField } from '@/src/components/ui';
import { useRefreshOnFocus } from '@/src/hooks/useRefreshOnFocus';
import {
    addDays,
    addWeeks,
    dateForDayOfWeek,
    formatDateKeyShort,
    formatShortDate,
    formatWeekRange,
    startOfMondayWeek,
    toDateKey,
} from '@/src/lib/dates';
import { assignmentColours } from '@/src/theme/colors';
import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import {
    DAYS,
    PLAN_MEALS,
    TEXT_CATEGORIES,
    textCategoryColours,
    textCategoryLabel,
    type AssignmentType,
    type EntryKind,
    type PlanItem,
    type PlanItemInput,
    type TextCategory,
} from '@/src/types/plans';
import { mealTypeLabel, type MealType } from '@/src/types/recipes';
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

type SlotContext = {
  dayOfWeek: number;
  mealType: MealType;
};

type ViewMode = 'list' | 'week';

const DEFAULT_TEXT_CATEGORY: TextCategory = 'other';

const assignmentLabel: Record<AssignmentType, string> = {
  individual: 'Individual',
  shared: 'Shared',
  household: 'Household',
};

const num = (value: string): number | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

const prepDateInputToDateKey = (value: string, year: number): string | null => {
  const trimmed = value.trim();

  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const match = /^(\d{1,2})-(\d{1,2})$/.exec(trimmed);

  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);

  if (!Number.isInteger(day) || !Number.isInteger(month)) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return toDateKey(date);
};

const dateKeyToPrepInput = (value: string | null): string => {
  if (!value) return '';

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) return value;

  return `${match[3]}-${match[2]}`;
};

const dateToPrepInput = (date: Date): string => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');

  return `${day}-${month}`;
};

export default function PlanScreen() {
  const t = useTheme();

  const [weekStart, setWeekStart] = useState(() => startOfMondayWeek(new Date()));
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const weekStartDate = toDateKey(weekStart);

  const { data: items, isLoading, isRefetching, refetch } = usePlanWeek(weekStartDate);
  const { data: status } = useWeeklyPlanStatus(weekStartDate);
  const { data: members } = usePlanMembers();
  const { data: recipes } = useRecipes();
  const { data: tags } = useTags();

  const createPlanItem = useCreatePlanItem();
  const updatePlanItem = useUpdatePlanItem();
  const deletePlanItem = useDeletePlanItem();
  const toggleComplete = useToggleWeeklyPlanComplete();

  useRefreshOnFocus(refetch);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlanItem | null>(null);
  const [slot, setSlot] = useState<SlotContext | null>(null);
  const [recipePickerOpen, setRecipePickerOpen] = useState(false);

  const [entryKind, setEntryKind] = useState<EntryKind>('recipe');
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [textCategory, setTextCategory] = useState<TextCategory>(DEFAULT_TEXT_CATEGORY);
  const [assignmentType, setAssignmentType] = useState<AssignmentType>('shared');
  const [assignedToUserId, setAssignedToUserId] = useState<string | null>(null);
  const [plannedServings, setPlannedServings] = useState('1');
  const [servingsApplicable, setServingsApplicable] = useState(true);
  const [notes, setNotes] = useState('');

  const [manualCalories, setManualCalories] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualFat, setManualFat] = useState('');

  const [isMealPrep, setIsMealPrep] = useState(false);
  const [prepDate, setPrepDate] = useState('');
  const [prepCompleted, setPrepCompleted] = useState(false);

  const membersById = useMemo(() => {
    return Object.fromEntries((members ?? []).map((member) => [member.userId, member]));
  }, [members]);

  const itemsBySlot = useMemo(() => {
    const map = new Map<string, PlanItem[]>();

    for (const item of items ?? []) {
      const key = makeSlotKey(item.dayOfWeek, item.mealType);
      const list = map.get(key) ?? [];

      if (!map.has(key)) map.set(key, list);
      list.push(item);
    }

    return map;
  }, [items]);

  const selectedRecipe = useMemo(() => {
    return (recipes ?? []).find((recipe) => recipe.id === recipeId) ?? null;
  }, [recipes, recipeId]);

  const openCreate = (nextSlot: SlotContext) => {
    setEditing(null);
    setSlot(nextSlot);
    setEntryKind('recipe');
    setRecipeId(recipes?.[0]?.id ?? null);
    setTitle('');
    setTextCategory(DEFAULT_TEXT_CATEGORY);
    setAssignmentType('shared');
    setAssignedToUserId(null);
    setPlannedServings('1');
    setServingsApplicable(true);
    setNotes('');
    setManualCalories('');
    setManualProtein('');
    setManualCarbs('');
    setManualFat('');
    setIsMealPrep(false);
    setPrepDate('');
    setPrepCompleted(false);
    setRecipePickerOpen(false);
    setModalOpen(true);
  };

  const openEdit = (item: PlanItem) => {
    setEditing(item);
    setSlot({ dayOfWeek: item.dayOfWeek, mealType: item.mealType });
    setEntryKind(item.entryKind);
    setRecipeId(item.recipeId);
    setTitle(item.title ?? '');
    setTextCategory(item.textCategory ?? DEFAULT_TEXT_CATEGORY);
    setAssignmentType(item.assignmentType);
    setAssignedToUserId(item.assignedToUserId);
    setPlannedServings(String(item.plannedServings));
    setServingsApplicable(item.servingsApplicable);
    setNotes(item.notes ?? '');
    setManualCalories(item.manualCalories != null ? String(item.manualCalories) : '');
    setManualProtein(item.manualProtein != null ? String(item.manualProtein) : '');
    setManualCarbs(item.manualCarbs != null ? String(item.manualCarbs) : '');
    setManualFat(item.manualFat != null ? String(item.manualFat) : '');
    setIsMealPrep(item.isMealPrep);
    setPrepDate(dateKeyToPrepInput(item.prepDate));
    setPrepCompleted(!!item.prepCompletedAt);
    setRecipePickerOpen(false);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setSlot(null);
    setRecipePickerOpen(false);
  };

  const buildInput = (): PlanItemInput | null => {
    if (!slot) return null;

    const servingsNumber = Number(plannedServings);

    if (servingsApplicable && (!Number.isFinite(servingsNumber) || servingsNumber <= 0)) {
      Alert.alert('Check servings', 'Planned servings must be greater than 0.');
      return null;
    }

    if (entryKind === 'recipe' && !recipeId) {
      Alert.alert('Choose a recipe', 'Recipe entries need a selected recipe.');
      return null;
    }

    if (entryKind === 'text' && textCategory === 'other' && !title.trim()) {
      Alert.alert('Add a title', 'Other entries need a title.');
      return null;
    }

    if (assignmentType === 'individual' && !assignedToUserId) {
      Alert.alert('Choose a person', 'Individual entries need to be assigned to someone.');
      return null;
    }

    const parsedPrepDate = isMealPrep
      ? prepDateInputToDateKey(prepDate, weekStart.getFullYear())
      : null;

    if (isMealPrep && prepDate.trim() && !parsedPrepDate) {
      Alert.alert('Check prep date', 'Use DD-MM, for example 21-06.');
      return null;
    }

    return {
      weekStartDate,
      dayOfWeek: slot.dayOfWeek,
      mealType: slot.mealType,
      assignmentType,
      assignedToUserId: assignmentType === 'individual' ? assignedToUserId : null,
      entryKind,
      recipeId: entryKind === 'recipe' ? recipeId : null,
      textCategory: entryKind === 'text' ? textCategory : null,
      title:
        entryKind === 'text'
          ? title.trim() || textCategoryLabel[textCategory]
          : null,
      notes: notes.trim() || null,
      plannedServings: servingsApplicable ? servingsNumber : 1,
      servingsApplicable,
      manualCalories: entryKind === 'text' ? num(manualCalories) : null,
      manualProtein: entryKind === 'text' ? num(manualProtein) : null,
      manualCarbs: entryKind === 'text' ? num(manualCarbs) : null,
      manualFat: entryKind === 'text' ? num(manualFat) : null,
      isMealPrep,
      prepDate: isMealPrep ? parsedPrepDate : null,
      prepCompletedAt: isMealPrep && prepCompleted ? new Date().toISOString() : null,
    };
  };

  const saveEntry = () => {
    const input = buildInput();
    if (!input) return;

    const onError = (error: any) => Alert.alert('Save failed', error.message ?? String(error));

    if (editing) {
      updatePlanItem.mutate({ id: editing.id, values: input }, { onSuccess: closeModal, onError });
    } else {
      createPlanItem.mutate(input, { onSuccess: closeModal, onError });
    }
  };

  const confirmDelete = () => {
    if (!editing) return;

    Alert.alert('Delete plan entry?', 'This will remove it from this week.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          deletePlanItem.mutate(
            { id: editing.id, weekStartDate },
            {
              onSuccess: closeModal,
              onError: (error: any) => Alert.alert('Delete failed', error.message ?? String(error)),
            }
          ),
      },
    ]);
  };

  const goToThisWeek = () => setWeekStart(startOfMondayWeek(new Date()));

  const busy =
    createPlanItem.isPending ||
    updatePlanItem.isPending ||
    deletePlanItem.isPending ||
    toggleComplete.isPending;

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
            <Text style={[styles.weekTitle, { color: t.text }]}>Weekly Plan</Text>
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
            value={!!status?.isComplete}
            onChange={(value) =>
              toggleComplete.mutate({ weekStartDate, isComplete: value })
            }
            label="Week plan complete"
          />
        </Card>

        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <Button label="This week" variant="secondary" onPress={goToThisWeek} style={{ flex: 1 }} />

          <View style={{ flex: 1 }}>
            <SegmentedControl
              value={viewMode}
              onChange={setViewMode}
              options={[
                { label: 'List', value: 'list' },
                { label: 'Week', value: 'week' },
              ]}
            />
          </View>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator />
          </View>
        ) : viewMode === 'list' ? (
          <ListWeekView
            weekStart={weekStart}
            itemsBySlot={itemsBySlot}
            membersById={membersById}
            onAdd={openCreate}
            onEdit={openEdit}
          />
        ) : (
          <HorizontalWeekView
            weekStart={weekStart}
            itemsBySlot={itemsBySlot}
            membersById={membersById}
            onAdd={openCreate}
            onEdit={openEdit}
          />
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" onRequestClose={closeModal}>
        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: t.bg }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modalHeader, { borderColor: t.border, backgroundColor: t.surface }]}>
            <Text style={{ color: t.text, fontSize: font.size.lg, fontWeight: '700' }}>
              {editing ? 'Edit plan entry' : 'Add plan entry'}
            </Text>

            <Pressable onPress={closeModal} hitSlop={8}>
              <Ionicons name="close" size={26} color={t.text} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
            keyboardShouldPersistTaps="handled"
          >
            {slot && (
              <Text style={{ color: t.textMuted }}>
                {DAYS.find((day) => day.dayOfWeek === slot.dayOfWeek)?.label} ·{' '}
                {mealTypeLabel[slot.mealType]}
              </Text>
            )}

            <SegmentedControl
              label="Entry type"
              value={entryKind}
              onChange={setEntryKind}
              options={[
                { label: 'Recipe', value: 'recipe' },
                { label: 'Text', value: 'text' },
              ]}
            />

            {entryKind === 'recipe' ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={[styles.label, { color: t.textMuted }]}>Recipe</Text>

                <Pressable
  onPress={() => {
    setModalOpen(false);
    setRecipePickerOpen(true);
  }}
  style={[
    styles.selectRecipeRow,
    { backgroundColor: t.surface, borderColor: t.border },
  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontWeight: '700' }}>
                      {selectedRecipe?.name ?? 'Select recipe'}
                    </Text>

                    <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
                      Search and filter your recipe library
                    </Text>
                  </View>

                  <Ionicons name="chevron-forward" size={20} color={t.textMuted} />
                </Pressable>

                {(recipes ?? []).length === 0 && (
                  <Text style={{ color: t.textMuted }}>
                    No recipes yet. Add recipes in the Recipes tab first.
                  </Text>
                )}
              </View>
            ) : (
              <>
                <View style={{ gap: spacing.sm }}>
                  <Text style={[styles.label, { color: t.textMuted }]}>Text category</Text>

                  <View style={styles.chipWrap}>
                    {TEXT_CATEGORIES.map((category) => (
                      <Chip
                        key={category}
                        label={textCategoryLabel[category]}
                        colour={textCategoryColours[category]}
                        selected={textCategory === category}
                        onPress={() => setTextCategory(category)}
                      />
                    ))}
                  </View>
                </View>

                <TextField
                  label={textCategory === 'other' ? 'Title *' : 'Title'}
                  value={title}
                  onChangeText={setTitle}
                  placeholder={
                    textCategory === 'other'
                      ? 'Required for Other'
                      : 'Optional, e.g. Zambrero, birthday, concert'
                  }
                />

                <Text style={[styles.sectionTitle, { color: t.text }]}>Optional macros</Text>

                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Cal"
                      value={manualCalories}
                      onChangeText={setManualCalories}
                      keyboardType="numeric"
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Protein g"
                      value={manualProtein}
                      onChangeText={setManualProtein}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Carbs g"
                      value={manualCarbs}
                      onChangeText={setManualCarbs}
                      keyboardType="numeric"
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Fat g"
                      value={manualFat}
                      onChangeText={setManualFat}
                      keyboardType="numeric"
                    />
                  </View>
                </View>
              </>
            )}

            <View style={{ gap: spacing.sm }}>
              <Text style={[styles.label, { color: t.textMuted }]}>Assignment</Text>

              <View style={styles.chipWrap}>
                {(members ?? []).map((member) => (
                  <Chip
                    key={member.userId}
                    label={member.displayName ?? member.email ?? 'Member'}
                    colour={member.colour}
                    selected={assignmentType === 'individual' && assignedToUserId === member.userId}
                    onPress={() => {
                      setAssignmentType('individual');
                      setAssignedToUserId(member.userId);
                    }}
                  />
                ))}

                <Chip
                  label="Shared"
                  colour={assignmentColours.shared}
                  selected={assignmentType === 'shared'}
                  onPress={() => {
                    setAssignmentType('shared');
                    setAssignedToUserId(null);
                  }}
                />

                <Chip
                  label="Household"
                  colour={assignmentColours.household}
                  selected={assignmentType === 'household'}
                  onPress={() => {
                    setAssignmentType('household');
                    setAssignedToUserId(null);
                  }}
                />
              </View>
            </View>

            <CheckRow
              value={!servingsApplicable}
              onChange={(notApplicable) => setServingsApplicable(!notApplicable)}
              label="Servings not applicable"
            />

            {servingsApplicable && (
              <TextField
                label="Planned servings"
                value={plannedServings}
                onChangeText={setPlannedServings}
                keyboardType="numeric"
                placeholder="1"
              />
            )}

            <Text style={[styles.sectionTitle, { color: t.text }]}>Meal prep</Text>

            <CheckRow value={isMealPrep} onChange={setIsMealPrep} label="This is meal prep" />

            {isMealPrep && (
              <>
                <TextField
                  label="Prep date"
                  value={prepDate}
                  onChangeText={setPrepDate}
                  placeholder="DD-MM"
                />

                <View style={styles.chipWrap}>
                  <Chip
                    label={`Today (${dateToPrepInput(new Date())})`}
                    selected={prepDate === dateToPrepInput(new Date())}
                    onPress={() => setPrepDate(dateToPrepInput(new Date()))}
                  />

                  <Chip
                    label={`Tomorrow (${dateToPrepInput(addDays(new Date(), 1))})`}
                    selected={prepDate === dateToPrepInput(addDays(new Date(), 1))}
                    onPress={() => setPrepDate(dateToPrepInput(addDays(new Date(), 1)))}
                  />

                  <Chip
                    label={`Sun before (${dateToPrepInput(addDays(weekStart, -1))})`}
                    selected={prepDate === dateToPrepInput(addDays(weekStart, -1))}
                    onPress={() => setPrepDate(dateToPrepInput(addDays(weekStart, -1)))}
                  />

                  {slot && (
                    <Chip
                      label={`Meal day (${dateToPrepInput(dateForDayOfWeek(weekStart, slot.dayOfWeek))})`}
                      selected={prepDate === dateToPrepInput(dateForDayOfWeek(weekStart, slot.dayOfWeek))}
                      onPress={() => setPrepDate(dateToPrepInput(dateForDayOfWeek(weekStart, slot.dayOfWeek)))}
                    />
                  )}

                  <Chip label="Clear" selected={!prepDate} onPress={() => setPrepDate('')} />
                </View>

                {editing && (
                  <CheckRow
                    value={prepCompleted}
                    onChange={setPrepCompleted}
                    label="Prep completed"
                  />
                )}
              </>
            )}

            <TextField
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional"
              multiline
            />

            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Button label="Cancel" variant="secondary" style={{ flex: 1 }} onPress={closeModal} />

              <Button
                label={editing ? 'Save' : 'Add'}
                style={{ flex: 1 }}
                busy={busy}
                onPress={saveEntry}
              />
            </View>

            {editing && (
              <Button
                label="Delete entry"
                variant="danger"
                busy={deletePlanItem.isPending}
                onPress={confirmDelete}
              />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <RecipePickerModal
  visible={recipePickerOpen}
  recipes={recipes ?? []}
  tags={tags ?? []}
  selectedRecipeId={recipeId}
  onSelect={(id) => {
    setRecipeId(id);
    setRecipePickerOpen(false);
    setModalOpen(true);
  }}
  onClose={() => {
    setRecipePickerOpen(false);
    setModalOpen(true);
  }}
/>
    </Screen>
  );
}

function ListWeekView({
  weekStart,
  itemsBySlot,
  membersById,
  onAdd,
  onEdit,
}: {
  weekStart: Date;
  itemsBySlot: Map<string, PlanItem[]>;
  membersById: Record<string, PlanMember>;
  onAdd: (slot: SlotContext) => void;
  onEdit: (item: PlanItem) => void;
}) {
  const t = useTheme();

  return (
    <>
      {DAYS.map((day) => {
        const date = dateForDayOfWeek(weekStart, day.dayOfWeek);

        return (
          <Card key={day.dayOfWeek}>
            <View style={styles.dayHeader}>
              <Text style={[styles.dayTitle, { color: t.text }]}>{day.label}</Text>
              <Text style={{ color: t.textMuted }}>{formatShortDate(date)}</Text>
            </View>

            {PLAN_MEALS.map((meal) => {
              const slotItems = itemsBySlot.get(makeSlotKey(day.dayOfWeek, meal)) ?? [];

              return (
                <MealSlot
                  key={`${day.dayOfWeek}-${meal}`}
                  dayOfWeek={day.dayOfWeek}
                  mealType={meal}
                  slotItems={slotItems}
                  membersById={membersById}
                  onAdd={onAdd}
                  onEdit={onEdit}
                />
              );
            })}
          </Card>
        );
      })}
    </>
  );
}

function HorizontalWeekView({
  weekStart,
  itemsBySlot,
  membersById,
  onAdd,
  onEdit,
}: {
  weekStart: Date;
  itemsBySlot: Map<string, PlanItem[]>;
  membersById: Record<string, PlanMember>;
  onAdd: (slot: SlotContext) => void;
  onEdit: (item: PlanItem) => void;
}) {
  const t = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator
      contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.md }}
    >
      {DAYS.map((day) => {
        const date = dateForDayOfWeek(weekStart, day.dayOfWeek);

        return (
          <View
            key={day.dayOfWeek}
            style={[styles.horizontalDay, { backgroundColor: t.surface, borderColor: t.border }]}
          >
            <Text style={[styles.dayTitle, { color: t.text }]}>{day.short}</Text>
            <Text style={{ color: t.textMuted, marginBottom: spacing.sm }}>{formatShortDate(date)}</Text>

            {PLAN_MEALS.map((meal) => {
              const slotItems = itemsBySlot.get(makeSlotKey(day.dayOfWeek, meal)) ?? [];

              return (
                <MealSlot
                  key={`${day.dayOfWeek}-${meal}`}
                  dayOfWeek={day.dayOfWeek}
                  mealType={meal}
                  slotItems={slotItems}
                  membersById={membersById}
                  onAdd={onAdd}
                  onEdit={onEdit}
                  compact
                />
              );
            })}
          </View>
        );
      })}
    </ScrollView>
  );
}

function MealSlot({
  dayOfWeek,
  mealType,
  slotItems,
  membersById,
  onAdd,
  onEdit,
  compact,
}: {
  dayOfWeek: number;
  mealType: MealType;
  slotItems: PlanItem[];
  membersById: Record<string, PlanMember>;
  onAdd: (slot: SlotContext) => void;
  onEdit: (item: PlanItem) => void;
  compact?: boolean;
}) {
  const t = useTheme();

  return (
    <View style={[styles.mealSlot, { borderColor: t.border }]}>
      <View style={styles.mealHeader}>
        <Text style={[styles.mealTitle, { color: t.text }]}>{mealTypeLabel[mealType]}</Text>

        <Pressable onPress={() => onAdd({ dayOfWeek, mealType })} hitSlop={8}>
          <Ionicons name="add-circle-outline" size={22} color={t.primary} />
        </Pressable>
      </View>

      {slotItems.length === 0 ? (
        <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>Nothing planned.</Text>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {slotItems.map((item) => (
            <PlanEntryCard
              key={item.id}
              item={item}
              member={item.assignedToUserId ? membersById[item.assignedToUserId] : null}
              onPress={() => onEdit(item)}
              compact={compact}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function PlanEntryCard({
  item,
  member,
  onPress,
  compact,
}: {
  item: PlanItem;
  member: PlanMember | null;
  onPress: () => void;
  compact?: boolean;
}) {
  const t = useTheme();

  const colour = getEntryColour(item, member);
  const label = getAssignmentLabel(item, member);
  const title = getEntryTitle(item);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.entryCard,
        {
          borderColor: t.border,
          backgroundColor: t.surfaceAlt,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={[styles.assignmentStripe, { backgroundColor: colour }]} />

      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: t.text, fontWeight: '700' }} numberOfLines={compact ? 2 : 1}>
          {title}
        </Text>

        <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
          {label}
          {item.servingsApplicable
            ? ` · ${item.plannedServings} serving${item.plannedServings === 1 ? '' : 's'}`
            : ' · servings n/a'}
          {item.entryKind === 'text' && item.textCategory ? ` · ${textCategoryLabel[item.textCategory]}` : ''}
        </Text>

        {item.isMealPrep ? (
          <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
            Meal prep{item.prepDate ? ` · ${formatDateKeyShort(item.prepDate)}` : ''}
            {item.prepCompletedAt ? ' · done' : ''}
          </Text>
        ) : null}

        {item.notes ? (
          <Text style={{ color: t.textMuted, fontSize: font.size.sm }} numberOfLines={compact ? 2 : undefined}>
            {item.notes}
          </Text>
        ) : null}
      </View>

      <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
    </Pressable>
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

function getEntryTitle(item: PlanItem) {
  if (item.entryKind === 'recipe') return item.recipe?.name ?? 'Recipe';

  if (item.title?.trim()) return item.title.trim();

  return textCategoryLabel[item.textCategory ?? 'other'];
}

function getEntryColour(item: PlanItem, member: PlanMember | null) {
  if (item.entryKind === 'text' && item.textCategory && textCategoryColours[item.textCategory]) {
    return textCategoryColours[item.textCategory]!;
  }

  if (item.assignmentType === 'individual') return member?.colour ?? '#64748b';
  if (item.assignmentType === 'shared') return assignmentColours.shared;

  return assignmentColours.household;
}

function getAssignmentLabel(item: PlanItem, member: PlanMember | null) {
  if (item.assignmentType === 'individual') {
    return member?.displayName ?? member?.email ?? 'Individual';
  }

  return assignmentLabel[item.assignmentType];
}

function makeSlotKey(dayOfWeek: number, mealType: MealType) {
  return `${dayOfWeek}-${mealType}`;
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
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayTitle: {
    fontSize: font.size.lg,
    fontWeight: '700',
  },
  horizontalDay: {
    width: 280,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  mealSlot: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mealTitle: {
    fontSize: font.size.body,
    fontWeight: '700',
  },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    overflow: 'hidden',
  },
  assignmentStripe: {
    width: 5,
    alignSelf: 'stretch',
    borderRadius: 999,
  },
  selectRecipeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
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
  sectionTitle: {
    fontSize: font.size.lg,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
});
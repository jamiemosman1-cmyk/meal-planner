import {
    useNextWeekPlanSummary,
    usePlanMembers,
    usePlanWeek,
    useToggleMealPrepComplete,
    useUpcomingMealPrepTasks,
    type PlanMember,
} from '@/src/api/plans';
import { Card, Screen } from '@/src/components/ui';
import { useRefreshOnFocus } from '@/src/hooks/useRefreshOnFocus';
import {
    addDays,
    addWeeks,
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
    emptyMacroTotals,
    macroLabel,
    textCategoryColours,
    textCategoryLabel,
    type MacroTotals,
    type PlanItem,
} from '@/src/types/plans';
import { mealTypeLabel } from '@/src/types/recipes';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

const assignmentLabel = {
  individual: 'Individual',
  shared: 'Shared',
  household: 'Household',
};

export default function DashboardScreen() {
  const t = useTheme();

  const today = new Date();
  const todayKey = toDateKey(today);
  const weekStart = startOfMondayWeek(today);
  const weekStartDate = toDateKey(weekStart);
  const nextWeekStartDate = toDateKey(addWeeks(weekStart, 1));

  const todayDayOfWeek = jsDayToPlanDay(today.getDay());

  const { data: items, isLoading, isRefetching, refetch } = usePlanWeek(weekStartDate);
  const { data: members } = usePlanMembers();
  const { data: nextWeek } = useNextWeekPlanSummary(nextWeekStartDate);
  const { data: prepTasks, refetch: refetchPrep } = useUpcomingMealPrepTasks(
    todayKey,
    toDateKey(addDays(today, 14))
  );
  const togglePrepComplete = useToggleMealPrepComplete();

  useRefreshOnFocus(refetch);
  useRefreshOnFocus(refetchPrep);

  const membersById = useMemo(() => {
    return Object.fromEntries((members ?? []).map((member) => [member.userId, member]));
  }, [members]);

  const todaysItems = useMemo(() => {
    return (items ?? [])
      .filter((item) => item.dayOfWeek === todayDayOfWeek)
      .sort((a, b) => a.mealType.localeCompare(b.mealType));
  }, [items, todayDayOfWeek]);

  const macros = useMemo(() => calculateMacroTotals(todaysItems), [todaysItems]);

  const nextWeekHasItems = (nextWeek?.itemCount ?? 0) > 0;
  const nextWeekComplete = !!nextWeek?.status?.isComplete;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
              refetchPrep();
            }}
            tintColor={t.text}
          />
        }
      >
        <View>
          <Text style={[styles.h1, { color: t.text }]}>Dashboard</Text>
          <Text style={{ color: t.textMuted }}>
            {formatShortDate(today)} · {formatWeekRange(weekStart)}
          </Text>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator />
          </View>
        ) : (
          <>
            <Card>
              <Text style={[styles.h2, { color: t.text }]}>Today’s macros</Text>

              <View style={styles.macroGrid}>
                <MacroBox label="Calories" value={macroLabel(macros.calories)} />
                <MacroBox label="Protein" value={`${macroLabel(macros.protein)}g`} />
                <MacroBox label="Carbs" value={`${macroLabel(macros.carbs)}g`} />
                <MacroBox label="Fat" value={`${macroLabel(macros.fat)}g`} />
              </View>

              <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
                {macros.entriesWithMacros} meal{macros.entriesWithMacros === 1 ? '' : 's'} with
                macro data
                {macros.entriesMissingMacros > 0
                  ? ` · ${macros.entriesMissingMacros} missing macro data`
                  : ''}
              </Text>
            </Card>

            <Card>
              <Text style={[styles.h2, { color: t.text }]}>Today’s meals</Text>

              {todaysItems.length === 0 ? (
                <Text style={{ color: t.textMuted }}>Nothing planned for today.</Text>
              ) : (
                <View style={{ gap: spacing.sm }}>
                  {todaysItems.map((item) => (
                    <DashboardMealCard
                      key={item.id}
                      item={item}
                      member={item.assignedToUserId ? membersById[item.assignedToUserId] : null}
                    />
                  ))}
                </View>
              )}
            </Card>

            <Card>
              <Text style={[styles.h2, { color: t.text }]}>Next week</Text>

              <View style={styles.statusRow}>
                <Ionicons
                  name={nextWeekHasItems ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={nextWeekHasItems ? t.success : t.textMuted}
                />
                <Text style={{ color: t.text }}>
                  {nextWeekHasItems
                    ? `${nextWeek?.itemCount ?? 0} planned item${
                        (nextWeek?.itemCount ?? 0) === 1 ? '' : 's'
                      }`
                    : 'No meals planned yet'}
                </Text>
              </View>

              <View style={styles.statusRow}>
                <Ionicons
                  name={nextWeekComplete ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={nextWeekComplete ? t.success : t.textMuted}
                />
                <Text style={{ color: t.text }}>
                  {nextWeekComplete ? 'Week plan marked complete' : 'Week plan not marked complete'}
                </Text>
              </View>
            </Card>

            <Card>
              <Text style={[styles.h2, { color: t.text }]}>Upcoming meal prep</Text>

              {(prepTasks ?? []).length === 0 ? (
                <Text style={{ color: t.textMuted }}>No upcoming prep tasks.</Text>
              ) : (
                <View style={{ gap: spacing.sm }}>
                  {(prepTasks ?? []).map((item) => (
                    <PrepTaskCard
                      key={item.id}
                      item={item}
                      member={item.assignedToUserId ? membersById[item.assignedToUserId] : null}
                      onComplete={() =>
                        Alert.alert('Mark prep complete?', getEntryTitle(item), [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Complete',
                            onPress: () =>
                              togglePrepComplete.mutate({
                                id: item.id,
                                weekStartDate: item.weekStartDate,
                                completed: true,
                              }),
                          },
                        ])
                      }
                    />
                  ))}
                </View>
              )}
            </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

function MacroBox({ label, value }: { label: string; value: string }) {
  const t = useTheme();

  return (
    <View style={[styles.macroBox, { backgroundColor: t.surfaceAlt, borderColor: t.border }]}>
      <Text style={{ color: t.text, fontWeight: '700', fontSize: font.size.lg }}>{value}</Text>
      <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>{label}</Text>
    </View>
  );
}

function DashboardMealCard({
  item,
  member,
}: {
  item: PlanItem;
  member: PlanMember | null;
}) {
  const t = useTheme();
  const colour = getEntryColour(item, member);

  return (
    <View style={[styles.itemCard, { borderColor: t.border, backgroundColor: t.surfaceAlt }]}>
      <View style={[styles.stripe, { backgroundColor: colour }]} />

      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: t.text, fontWeight: '700' }}>{getEntryTitle(item)}</Text>

        <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
          {mealTypeLabel[item.mealType]} · {getAssignmentLabel(item, member)}
          {item.servingsApplicable
            ? ` · ${item.plannedServings} serving${item.plannedServings === 1 ? '' : 's'}`
            : ' · servings n/a'}
        </Text>

        {item.notes ? (
          <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>{item.notes}</Text>
        ) : null}
      </View>
    </View>
  );
}

function PrepTaskCard({
  item,
  member,
  onComplete,
}: {
  item: PlanItem;
  member: PlanMember | null;
  onComplete: () => void;
}) {
  const t = useTheme();

  return (
    <View style={[styles.itemCard, { borderColor: t.border, backgroundColor: t.surfaceAlt }]}>
      <View style={[styles.stripe, { backgroundColor: getEntryColour(item, member) }]} />

      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: t.text, fontWeight: '700' }}>{getEntryTitle(item)}</Text>

        <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
          {item.prepDate ? `Prep ${formatDateKeyShort(item.prepDate)}` : 'Prep date not set'} ·{' '}
          {getAssignmentLabel(item, member)}
        </Text>

        <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
          For {mealTypeLabel[item.mealType]} · {item.plannedServings} serving
          {item.plannedServings === 1 ? '' : 's'}
        </Text>
      </View>

<Pressable
  onPress={onComplete}
  hitSlop={8}
  style={[styles.doneButton, { borderColor: t.success }]}
>
  <Text style={{ color: t.success, fontWeight: '700', fontSize: font.size.sm }}>
    Mark done
  </Text>
</Pressable>
    </View>
  );
}

function calculateMacroTotals(items: PlanItem[]): MacroTotals {
  const totals = emptyMacroTotals();

  for (const item of items) {
    if (item.entryKind === 'recipe') {
      const recipe = item.recipe;

      if (
        !recipe ||
        recipe.caloriesPerServe == null ||
        recipe.proteinPerServe == null ||
        recipe.carbsPerServe == null ||
        recipe.fatPerServe == null
      ) {
        totals.entriesMissingMacros += 1;
        continue;
      }

      const multiplier = item.servingsApplicable ? item.plannedServings : 1;

      totals.calories += recipe.caloriesPerServe * multiplier;
      totals.protein += recipe.proteinPerServe * multiplier;
      totals.carbs += recipe.carbsPerServe * multiplier;
      totals.fat += recipe.fatPerServe * multiplier;
      totals.entriesWithMacros += 1;
      continue;
    }

    const hasAnyManualMacro =
      item.manualCalories != null ||
      item.manualProtein != null ||
      item.manualCarbs != null ||
      item.manualFat != null;

    if (!hasAnyManualMacro) {
      totals.entriesMissingMacros += 1;
      continue;
    }

    totals.calories += item.manualCalories ?? 0;
    totals.protein += item.manualProtein ?? 0;
    totals.carbs += item.manualCarbs ?? 0;
    totals.fat += item.manualFat ?? 0;
    totals.entriesWithMacros += 1;
  }

  return totals;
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

function jsDayToPlanDay(jsDay: number) {
  return jsDay === 0 ? 7 : jsDay;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  h1: { fontSize: font.size.xl, fontWeight: '700' },
  h2: { fontSize: font.size.lg, fontWeight: '700' },
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  macroBox: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    width: '48%',
    gap: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    overflow: 'hidden',
  },
  stripe: {
    width: 5,
    alignSelf: 'stretch',
    borderRadius: 999,
  },
  doneButton: {
  borderWidth: 1,
  borderRadius: radius.pill,
  paddingHorizontal: 10,
  paddingVertical: 6,
},
});
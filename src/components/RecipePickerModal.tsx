import { Chip, Screen, TextField } from '@/src/components/ui';
import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import {
    EFFORT_LEVELS,
    MEAL_TYPES,
    effortLabel,
    mealTypeLabel,
    type EffortLevel,
    type MealType,
    type RecipeListItem,
    type Tag,
} from '@/src/types/recipes';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

type TimeFilter = 15 | 30 | 45 | 60 | null;

const timeFilterLabel: Record<Exclude<TimeFilter, null>, string> = {
  15: 'Under 15 min',
  30: 'Under 30 min',
  45: 'Under 45 min',
  60: 'Under 60 min',
};

export function RecipePickerModal({
  visible,
  recipes,
  tags,
  selectedRecipeId,
  onSelect,
  onClose,
}: {
  visible: boolean;
  recipes: RecipeListItem[];
  tags: Tag[];
  selectedRecipeId: string | null;
  onSelect: (recipeId: string) => void;
  onClose: () => void;
}) {
  const t = useTheme();

  const [search, setSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);

  const [mealFilter, setMealFilter] = useState<MealType | null>(null);
  const [effortFilter, setEffortFilter] = useState<EffortLevel | null>(null);
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const [favOnly, setFavOnly] = useState(false);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>(null);
  const [proteinFilter, setProteinFilter] = useState('');

  const activeFilterCount =
    (mealFilter ? 1 : 0) +
    (effortFilter ? 1 : 0) +
    (favOnly ? 1 : 0) +
    (timeFilter ? 1 : 0) +
    (proteinFilter.trim() ? 1 : 0) +
    tagFilter.length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const proteinQ = proteinFilter.trim().toLowerCase();

    return recipes.filter((recipe) => {
      const totalTime = (recipe.prepTime ?? 0) + (recipe.cookTime ?? 0);

      if (q && !recipe.name.toLowerCase().includes(q)) return false;
      if (mealFilter && recipe.mealType !== mealFilter) return false;
      if (effortFilter && recipe.effortLevel !== effortFilter) return false;
      if (favOnly && !recipe.isFavourite) return false;
      if (timeFilter && totalTime > timeFilter) return false;

      if (proteinQ && !(recipe.mainProtein ?? '').toLowerCase().includes(proteinQ)) {
        return false;
      }

      if (tagFilter.length) {
        const ids = new Set(recipe.tags.map((tag) => tag.id));
        if (!tagFilter.every((id) => ids.has(id))) return false;
      }

      return true;
    });
  }, [recipes, search, mealFilter, effortFilter, favOnly, timeFilter, proteinFilter, tagFilter]);

  const selectedRecipe = recipes.find((recipe) => recipe.id === selectedRecipeId) ?? null;

  const toggleTag = (tagId: string) => {
    setTagFilter((current) =>
      current.includes(tagId) ? current.filter((x) => x !== tagId) : [...current, tagId]
    );
  };

  const clearFilters = () => {
    setMealFilter(null);
    setEffortFilter(null);
    setTagFilter([]);
    setFavOnly(false);
    setTimeFilter(null);
    setProteinFilter('');
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <Screen>
        <View style={[styles.modalHeader, { backgroundColor: t.surface, borderColor: t.border }]}>
          <Text style={{ color: t.text, fontSize: font.size.lg, fontWeight: '700' }}>
            Select recipe
          </Text>

          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={26} color={t.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
          {selectedRecipe && (
            <View style={[styles.selectedBox, { backgroundColor: t.surface, borderColor: t.border }]}>
              <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>Selected</Text>
              <Text style={{ color: t.text, fontWeight: '700' }}>{selectedRecipe.name}</Text>
            </View>
          )}

          <TextField value={search} onChangeText={setSearch} placeholder="Search recipes…" />

          <View style={styles.topRow}>
            <Pressable
              onPress={() => setFilterOpen((value) => !value)}
              style={[styles.filterButton, { backgroundColor: t.surface, borderColor: t.border }]}
            >
              <Ionicons name="filter-outline" size={18} color={t.text} />
              <Text style={{ color: t.text, fontWeight: '700' }}>
                Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
              </Text>
            </Pressable>

            {activeFilterCount > 0 && (
              <Pressable onPress={clearFilters}>
                <Text style={{ color: t.primary, fontWeight: '700' }}>Clear</Text>
              </Pressable>
            )}
          </View>

          {filterOpen && (
            <View style={[styles.filterPanel, { backgroundColor: t.surface, borderColor: t.border }]}>
              <View style={{ gap: spacing.sm }}>
                <Text style={[styles.sectionTitle, { color: t.text }]}>Meal type</Text>
                <View style={styles.chipRow}>
                  <Chip label="All" selected={mealFilter === null} onPress={() => setMealFilter(null)} />
                  {MEAL_TYPES.map((meal) => (
                    <Chip
                      key={meal}
                      label={mealTypeLabel[meal]}
                      selected={mealFilter === meal}
                      onPress={() => setMealFilter(meal)}
                    />
                  ))}
                </View>
              </View>

              <View style={{ gap: spacing.sm }}>
                <Text style={[styles.sectionTitle, { color: t.text }]}>Effort</Text>
                <View style={styles.chipRow}>
                  <Chip
                    label="All"
                    selected={effortFilter === null}
                    onPress={() => setEffortFilter(null)}
                  />
                  {EFFORT_LEVELS.map((effort) => (
                    <Chip
                      key={effort}
                      label={effortLabel[effort]}
                      selected={effortFilter === effort}
                      onPress={() => setEffortFilter(effort)}
                    />
                  ))}
                </View>
              </View>

              <View style={{ gap: spacing.sm }}>
                <Text style={[styles.sectionTitle, { color: t.text }]}>Total time</Text>
                <View style={styles.chipRow}>
                  <Chip label="Any" selected={timeFilter === null} onPress={() => setTimeFilter(null)} />
                  {[15, 30, 45, 60].map((minutes) => (
                    <Chip
                      key={minutes}
                      label={timeFilterLabel[minutes as Exclude<TimeFilter, null>]}
                      selected={timeFilter === minutes}
                      onPress={() => setTimeFilter(minutes as Exclude<TimeFilter, null>)}
                    />
                  ))}
                </View>
              </View>

              <TextField
                label="Main protein"
                value={proteinFilter}
                onChangeText={setProteinFilter}
                placeholder="e.g. chicken, tofu"
              />

              <View style={{ gap: spacing.sm }}>
                <Text style={[styles.sectionTitle, { color: t.text }]}>Tags</Text>

                {!!tags.length ? (
                  <View style={styles.chipRow}>
                    {tags.map((tag) => (
                      <Chip
                        key={tag.id}
                        label={tag.name}
                        colour={tag.colour}
                        selected={tagFilter.includes(tag.id)}
                        onPress={() => toggleTag(tag.id)}
                      />
                    ))}
                  </View>
                ) : (
                  <Text style={{ color: t.textMuted }}>No tags yet.</Text>
                )}
              </View>

              <View style={styles.chipRow}>
                <Chip
                  label="♥ Favourites"
                  selected={favOnly}
                  onPress={() => setFavOnly((value) => !value)}
                />
              </View>
            </View>
          )}

          <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
            {filtered.length} recipe{filtered.length === 1 ? '' : 's'}
          </Text>

          <View style={{ gap: spacing.sm }}>
            {filtered.map((recipe) => {
              const selected = recipe.id === selectedRecipeId;
              const totalTime = (recipe.prepTime ?? 0) + (recipe.cookTime ?? 0);

              return (
                <Pressable
                  key={recipe.id}
                  onPress={() => {
                    onSelect(recipe.id);
                    onClose();
                  }}
                  style={[
                    styles.recipeRow,
                    {
                      backgroundColor: selected ? t.primary : t.surface,
                      borderColor: selected ? t.primary : t.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ color: selected ? '#fff' : t.text, fontWeight: '700' }}>
                      {recipe.name}
                    </Text>

                    <Text style={{ color: selected ? '#fff' : t.textMuted, fontSize: font.size.sm }}>
                      {recipe.mealType ? mealTypeLabel[recipe.mealType] : 'Meal'} ·{' '}
                      {totalTime ? `${totalTime} min` : 'time not set'}
                      {recipe.mainProtein ? ` · ${recipe.mainProtein}` : ''}
                    </Text>

                    {!!recipe.tags.length && (
                      <Text
                        style={{ color: selected ? '#fff' : t.textMuted, fontSize: font.size.sm }}
                        numberOfLines={1}
                      >
                        {recipe.tags.map((tag) => tag.name).join(', ')}
                      </Text>
                    )}
                  </View>

                  {selected && <Ionicons name="checkmark-circle" size={22} color="#fff" />}
                </Pressable>
              );
            })}
          </View>

          {filtered.length === 0 && (
            <Text style={{ color: t.textMuted, textAlign: 'center', marginTop: spacing.lg }}>
              No recipes match these filters.
            </Text>
          )}
        </ScrollView>
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    paddingTop: 52,
    borderBottomWidth: 1,
  },
  selectedBox: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  filterPanel: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: font.size.body,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  recipeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
});
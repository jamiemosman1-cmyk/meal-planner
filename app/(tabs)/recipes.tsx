import { useRecipes, useTags, useToggleFavourite } from '@/src/api/recipes';
import { RecipeCard } from '@/src/components/RecipeCard';
import { Button, Chip, Screen, TextField } from '@/src/components/ui';
import { useRefreshOnFocus } from '@/src/hooks/useRefreshOnFocus';
import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import {
    EFFORT_LEVELS,
    MEAL_TYPES,
    effortLabel,
    mealTypeLabel,
    type EffortLevel,
    type MealType,
} from '@/src/types/recipes';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    Pressable,
    RefreshControl,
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

export default function RecipesScreen() {
  const t = useTheme();
  const { data: recipes, isLoading, isRefetching, refetch } = useRecipes();
  const { data: tags } = useTags();
  const toggleFav = useToggleFavourite();

  useRefreshOnFocus(refetch);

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
    const list = recipes ?? [];
    const q = search.trim().toLowerCase();
    const proteinQ = proteinFilter.trim().toLowerCase();

    return list.filter((recipe) => {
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
  }, [recipes, search, mealFilter, effortFilter, tagFilter, favOnly, timeFilter, proteinFilter]);

  const toggleTag = (id: string) => {
    setTagFilter((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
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

  const Header = (
    <View style={{ gap: spacing.md, paddingBottom: spacing.sm }}>
      <TextField value={search} onChangeText={setSearch} placeholder="Search recipes…" />

      <View style={styles.topRow}>
        <Pressable
          onPress={() => setFilterOpen(true)}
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

      <Text style={{ color: t.textMuted, fontSize: font.size.sm }}>
        {filtered.length} recipe{filtered.length === 1 ? '' : 's'}
      </Text>
    </View>
  );

  return (
    <Screen>
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(recipe) => recipe.id}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: 96 }}
          ListHeaderComponent={Header}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={t.text} />
          }
          renderItem={({ item }) => (
            <RecipeCard
              recipe={item}
              onPress={() => router.push(`/recipe/${item.id}`)}
              onToggleFavourite={() =>
                toggleFav.mutate({ recipeId: item.id, isFavourite: item.isFavourite })
              }
            />
          )}
          ListEmptyComponent={
            <Text style={{ color: t.textMuted, textAlign: 'center', marginTop: spacing.xl }}>
              No recipes match. Adjust filters or tap + to add one.
            </Text>
          }
        />
      )}

      <Pressable
        onPress={() => router.push('/recipe/edit')}
        style={[styles.fab, { backgroundColor: t.primary }]}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>

      <Modal visible={filterOpen} animationType="slide" onRequestClose={() => setFilterOpen(false)}>
        <Screen>
          <View style={[styles.modalHeader, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={{ color: t.text, fontSize: font.size.lg, fontWeight: '700' }}>
              Recipe filters
            </Text>

            <Pressable onPress={() => setFilterOpen(false)} hitSlop={8}>
              <Ionicons name="close" size={26} color={t.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.lg }}>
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

              {!!tags?.length ? (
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

            <View style={{ gap: spacing.sm }}>
              <Text style={[styles.sectionTitle, { color: t.text }]}>Other</Text>
              <View style={styles.chipRow}>
                <Chip
                  label="♥ Favourites"
                  selected={favOnly}
                  onPress={() => setFavOnly((value) => !value)}
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Button label="Clear" variant="secondary" style={{ flex: 1 }} onPress={clearFilters} />
              <Button label="Show recipes" style={{ flex: 1 }} onPress={() => setFilterOpen(false)} />
            </View>
          </ScrollView>
        </Screen>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  sectionTitle: {
    fontSize: font.size.body,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    paddingTop: 52,
    borderBottomWidth: 1,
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
});
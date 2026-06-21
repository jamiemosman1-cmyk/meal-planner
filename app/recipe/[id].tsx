import {
    useDeleteRecipe,
    useRecipe,
    useToggleFavourite,
    useUpsertRating,
} from '@/src/api/recipes';
import { Button, Card, Chip, Stars, TextField } from '@/src/components/ui';
import { useAuth } from '@/src/providers/AuthProvider';
import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { effortLabel, mealTypeLabel, type RecipeRatingView } from '@/src/types/recipes';
import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const { session } = useAuth();
  const { data: recipe, isLoading } = useRecipe(id);
  const toggleFav = useToggleFavourite();
  const upsertRating = useUpsertRating();
  const deleteRecipe = useDeleteRecipe();

  const myId = session?.user.id;
  const myRating = recipe?.ratings.find((r) => r.userId === myId) ?? null;
  const partnerRatings = recipe?.ratings.filter((r) => r.userId !== myId) ?? [];

  const [stars, setStars] = useState(0);
  const [again, setAgain] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (myRating) {
      setStars(myRating.rating ?? 0);
      setAgain(!!myRating.wouldMakeAgain);
      setNote(myRating.notes ?? '');
    }
  }, [myRating?.rating, myRating?.wouldMakeAgain, myRating?.notes]);

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: t.bg }]}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!recipe) {
    return (
      <View style={[styles.center, { backgroundColor: t.bg, padding: spacing.lg }]}>
        <Text style={{ color: t.textMuted }}>Recipe not found.</Text>
        <Button
          label="Go back"
          variant="secondary"
          onPress={() => router.back()}
          style={{ marginTop: spacing.md }}
        />
      </View>
    );
  }

  const rated = recipe.ratings.filter((r) => r.rating != null);
  const avg = rated.length
    ? (rated.reduce((sum, r) => sum + (r.rating ?? 0), 0) / rated.length).toFixed(1)
    : null;

  const totalTime = (recipe.prepTime ?? 0) + (recipe.cookTime ?? 0);

  const confirmDelete = () => {
    Alert.alert('Delete recipe?', `"${recipe.name}" will be removed from the library.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteRecipe.mutate(recipe.id, { onSuccess: () => router.back() }),
      },
    ]);
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
    >
      <Stack.Screen options={{ title: recipe.name }} />

      <View style={[styles.banner, { backgroundColor: t.surfaceAlt }]}>
        <Ionicons name="restaurant-outline" size={32} color={t.textMuted} />
      </View>

      <Card>
        <View style={styles.headRow}>
          <Text style={[styles.title, { color: t.text }]}>{recipe.name}</Text>

          <Pressable
            onPress={() =>
              toggleFav.mutate({ recipeId: recipe.id, isFavourite: recipe.isFavourite })
            }
            hitSlop={8}
          >
            <Ionicons
              name={recipe.isFavourite ? 'heart' : 'heart-outline'}
              size={26}
              color={recipe.isFavourite ? t.danger : t.textMuted}
            />
          </Pressable>
        </View>

        {recipe.description ? <Text style={{ color: t.textMuted }}>{recipe.description}</Text> : null}

        <View style={styles.metaWrap}>
          <Meta label="Meal" value={recipe.mealType ? mealTypeLabel[recipe.mealType] : '—'} />
          <Meta label="Servings" value={String(recipe.servings)} />
          <Meta label="Effort" value={recipe.effortLevel ? effortLabel[recipe.effortLevel] : '—'} />
          <Meta label="Time" value={totalTime ? `${totalTime} min` : '—'} />
          <Meta label="Protein src" value={recipe.mainProtein ?? '—'} />
        </View>

        {recipe.tags.length > 0 && (
          <View style={styles.chipRow}>
            {recipe.tags.map((tag) => (
              <Chip key={tag.id} label={tag.name} colour={tag.colour} />
            ))}
          </View>
        )}
      </Card>

      <Card>
        <SectionTitle>Macros (per serve)</SectionTitle>

        <View style={styles.macroRow}>
          <Macro label="Calories" value={recipe.caloriesPerServe} unit="kcal" />
          <Macro label="Protein" value={recipe.proteinPerServe} unit="g" />
          <Macro label="Carbs" value={recipe.carbsPerServe} unit="g" />
          <Macro label="Fat" value={recipe.fatPerServe} unit="g" />
        </View>

        <Text style={{ color: t.textMuted, fontSize: 11 }}>
          Daily/weekly totals arrive in Phase 6.
        </Text>
      </Card>

      <Card>
        <SectionTitle>Ingredients</SectionTitle>

        {recipe.ingredients.length === 0 ? (
          <Text style={{ color: t.textMuted }}>
          No ingredients added yet. Tap Edit to add them.
          </Text>
        ) : (
          recipe.ingredients.map((ing) => (
            <View key={ing.id} style={styles.ingRow}>
              <Text style={{ color: t.text, flex: 1 }}>
                {ing.name}
                {ing.isOptional ? ' (optional)' : ''}
                {ing.isPantryStaple ? ' · pantry' : ''}
              </Text>
              <Text style={{ color: t.textMuted }}>
                {ing.amount != null ? ing.amount : ''} {ing.unitLabel ?? ''}
              </Text>
            </View>
          ))
        )}
      </Card>

      {recipe.instructions ? (
        <Card>
          <SectionTitle>Instructions</SectionTitle>
          <Text style={{ color: t.text, lineHeight: 22 }}>{recipe.instructions}</Text>
        </Card>
      ) : null}

      {recipe.notes ? (
        <Card>
          <SectionTitle>Notes</SectionTitle>
          <Text style={{ color: t.text, lineHeight: 22 }}>{recipe.notes}</Text>
        </Card>
      ) : null}

      <Card>
        <SectionTitle>Ratings{avg ? ` · avg ${avg}` : ''}</SectionTitle>

        <Text style={[styles.subLabel, { color: t.textMuted }]}>Your rating</Text>
        <Stars value={stars} onChange={setStars} />

        <Pressable onPress={() => setAgain((v) => !v)} style={styles.againRow}>
          <Ionicons
            name={again ? 'checkbox' : 'square-outline'}
            size={20}
            color={again ? t.success : t.textMuted}
          />
          <Text style={{ color: t.text }}>Would make again</Text>
        </Pressable>

        <TextField value={note} onChangeText={setNote} placeholder="Notes (optional)" multiline />

        <Button
          label="Save my rating"
          busy={upsertRating.isPending}
          onPress={() =>
            upsertRating.mutate({
              recipeId: recipe.id,
              rating: stars || null,
              wouldMakeAgain: again,
              notes: note.trim() || null,
            })
          }
        />

        <View style={[styles.divider, { backgroundColor: t.border }]} />

        <Text style={[styles.subLabel, { color: t.textMuted }]}>Household</Text>

        {partnerRatings.length === 0 ? (
          <Text style={{ color: t.textMuted }}>No rating from the other person yet.</Text>
        ) : (
          partnerRatings.map((rating) => <PartnerRating key={rating.userId} rating={rating} />)
        )}
      </Card>

      <View style={{ flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl }}>
        <Button
          label="Edit"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/recipe/edit', params: { id: recipe.id } })}
        />
        <Button
          label="Delete"
          variant="danger"
          style={{ flex: 1 }}
          busy={deleteRecipe.isPending}
          onPress={confirmDelete}
        />
      </View>
    </ScrollView>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  const t = useTheme();

  return <Text style={{ color: t.text, fontSize: font.size.lg, fontWeight: '600' }}>{children}</Text>;
}

function Meta({ label, value }: { label: string; value: string }) {
  const t = useTheme();

  return (
    <View style={{ minWidth: 80 }}>
      <Text style={{ color: t.textMuted, fontSize: 11 }}>{label}</Text>
      <Text style={{ color: t.text, fontWeight: '600' }}>{value}</Text>
    </View>
  );
}

function Macro({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  const t = useTheme();

  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ color: t.text, fontSize: font.size.lg, fontWeight: '700' }}>
        {value ?? '—'}
      </Text>
      <Text style={{ color: t.textMuted, fontSize: 11 }}>
        {label}
        {value != null ? ` (${unit})` : ''}
      </Text>
    </View>
  );
}

function PartnerRating({ rating }: { rating: RecipeRatingView }) {
  const t = useTheme();

  return (
    <View style={{ gap: 4, paddingVertical: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {rating.colour && (
          <View
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: rating.colour,
            }}
          />
        )}
        <Text style={{ color: t.text, fontWeight: '600' }}>{rating.displayName ?? 'Member'}</Text>
        <Stars value={rating.rating ?? 0} size={16} />
        {rating.wouldMakeAgain != null && (
          <Text style={{ color: rating.wouldMakeAgain ? t.success : t.textMuted, fontSize: 12 }}>
            {rating.wouldMakeAgain ? '· would remake' : '· would not remake'}
          </Text>
        )}
      </View>

      {rating.notes ? <Text style={{ color: t.textMuted }}>{rating.notes}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  banner: {
    height: 120,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    fontSize: font.size.xl,
    fontWeight: '700',
    flex: 1,
  },
  metaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing.sm,
  },
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  subLabel: {
    fontSize: font.size.sm,
    fontWeight: '600',
    marginTop: 4,
  },
  againRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    marginVertical: spacing.sm,
  },
});
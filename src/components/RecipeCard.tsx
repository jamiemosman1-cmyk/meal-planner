import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { mealTypeLabel, type RecipeListItem } from '@/src/types/recipes';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export function RecipeCard({
  recipe,
  onPress,
  onToggleFavourite,
}: {
  recipe: RecipeListItem;
  onPress: () => void;
  onToggleFavourite: () => void;
}) {
  const t = useTheme();
  const totalTime = (recipe.prepTime ?? 0) + (recipe.cookTime ?? 0);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: t.surface, borderColor: t.border, opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <View style={[styles.thumb, { backgroundColor: t.surfaceAlt }]}>
        <Ionicons name="restaurant-outline" size={22} color={t.textMuted} />
      </View>

      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.titleRow}>
          <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
            {recipe.name}
          </Text>

          <Pressable onPress={onToggleFavourite} hitSlop={8}>
            <Ionicons
              name={recipe.isFavourite ? 'heart' : 'heart-outline'}
              size={22}
              color={recipe.isFavourite ? t.danger : t.textMuted}
            />
          </Pressable>
        </View>

        <Text style={[styles.meta, { color: t.textMuted }]} numberOfLines={1}>
          {recipe.mealType ? mealTypeLabel[recipe.mealType] : 'Any'}
          {totalTime > 0 ? ` · ${totalTime} min` : ''}
          {recipe.caloriesPerServe != null ? ` · ${recipe.caloriesPerServe} kcal` : ''}
          {recipe.proteinPerServe != null ? ` · ${recipe.proteinPerServe}g P` : ''}
        </Text>

        {recipe.tags.length > 0 && (
          <View style={styles.tagRow}>
            {recipe.tags.slice(0, 3).map((tag) => (
              <View key={tag.id} style={[styles.tag, { borderColor: t.border }]}>
                {tag.colour && <View style={[styles.tagDot, { backgroundColor: tag.colour }]} />}
                <Text style={{ color: t.textMuted, fontSize: 11 }}>{tag.name}</Text>
              </View>
            ))}

            {recipe.tags.length > 3 && (
              <Text style={{ color: t.textMuted, fontSize: 11 }}>+{recipe.tags.length - 3}</Text>
            )}
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {
    fontSize: font.size.body,
    fontWeight: '700',
    flex: 1,
  },
  meta: {
    fontSize: font.size.sm,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
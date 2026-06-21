import {
    useCreateRecipe,
    useCreateTag,
    useRecipe,
    useTags,
    useUpdateRecipe,
} from '@/src/api/recipes';
import { RecipeIngredientsEditor } from '@/src/components/RecipeIngredientsEditor';
import { Button, Chip, SegmentedControl, TextField } from '@/src/components/ui';
import { font, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import {
    EFFORT_LEVELS,
    MEAL_TYPES,
    effortLabel,
    mealTypeLabel,
    type EffortLevel,
    type MealType,
    type RecipeIngredientInput,
    type RecipeInput,
} from '@/src/types/recipes';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

const num = (value: string): number | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const number = Number(trimmed);
  return Number.isFinite(number) ? number : null;
};

export default function RecipeEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const t = useTheme();

  const { data: existing, isLoading } = useRecipe(id);
  const { data: tags } = useTags();
  const createRecipe = useCreateRecipe();
  const updateRecipe = useUpdateRecipe();
  const createTag = useCreateTag();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [mealType, setMealType] = useState<MealType>('dinner');
  const [servings, setServings] = useState('2');
  const [prep, setPrep] = useState('');
  const [cook, setCook] = useState('');
  const [effort, setEffort] = useState<EffortLevel>('low');
  const [protein, setProtein] = useState('');
  const [instructions, setInstructions] = useState('');
  const [notes, setNotes] = useState('');
  const [cal, setCal] = useState('');
  const [pro, setPro] = useState('');
  const [carb, setCarb] = useState('');
  const [fat, setFat] = useState('');
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [stagedIngredients, setStagedIngredients] = useState<RecipeIngredientInput[]>([]);

  const prefilled = useRef(false);

  useEffect(() => {
    if (isEdit && existing && !prefilled.current) {
      prefilled.current = true;

      setName(existing.name);
      setDescription(existing.description ?? '');
      setMealType(existing.mealType ?? 'dinner');
      setServings(String(existing.servings));
      setPrep(existing.prepTime != null ? String(existing.prepTime) : '');
      setCook(existing.cookTime != null ? String(existing.cookTime) : '');
      setEffort(existing.effortLevel ?? 'low');
      setProtein(existing.mainProtein ?? '');
      setInstructions(existing.instructions ?? '');
      setNotes(existing.notes ?? '');
      setCal(existing.caloriesPerServe != null ? String(existing.caloriesPerServe) : '');
      setPro(existing.proteinPerServe != null ? String(existing.proteinPerServe) : '');
      setCarb(existing.carbsPerServe != null ? String(existing.carbsPerServe) : '');
      setFat(existing.fatPerServe != null ? String(existing.fatPerServe) : '');
      setTagIds(existing.tags.map((tag) => tag.id));
      setStagedIngredients(
        existing.ingredients.map((ingredient) => ({
          ingredientId: ingredient.ingredientId,
          name: ingredient.name,
          amount: ingredient.amount,
          unitCode: ingredient.unitCode,
          isOptional: ingredient.isOptional,
          notes: ingredient.notes,
        }))
      );
    }
  }, [isEdit, existing]);

  const servingsNum = Number(servings);
  const valid = name.trim().length > 0 && Number.isFinite(servingsNum) && servingsNum > 0;
  const busy = createRecipe.isPending || updateRecipe.isPending;

  const toggleTag = (tagId: string) => {
    setTagIds((current) =>
      current.includes(tagId) ? current.filter((x) => x !== tagId) : [...current, tagId]
    );
  };

  const addNewTag = () => {
    const label = newTag.trim();
    if (!label) return;

    createTag.mutate(
      { name: label, colour: null },
      {
        onSuccess: (tag) => {
          setTagIds((current) => [...current, tag.id]);
          setNewTag('');
        },
        onError: (error: any) =>
          Alert.alert('Could not add tag', error.message ?? String(error)),
      }
    );
  };

  const onSave = () => {
    if (!valid) {
      return Alert.alert('Check the form', 'A name and a servings value greater than 0 are required.');
    }

    const values: RecipeInput = {
      name: name.trim(),
      description: description.trim() || null,
      mealType,
      servings: servingsNum,
      prepTime: num(prep),
      cookTime: num(cook),
      effortLevel: effort,
      mainProtein: protein.trim() || null,
      instructions: instructions.trim() || null,
      notes: notes.trim() || null,
      caloriesPerServe: num(cal),
      proteinPerServe: num(pro),
      carbsPerServe: num(carb),
      fatPerServe: num(fat),
      tagIds,
      ingredients: stagedIngredients,
    };

    const onOk = () => router.back();
    const onErr = (error: any) => Alert.alert('Save failed', error.message ?? String(error));

    if (isEdit) {
      updateRecipe.mutate({ id: id!, values }, { onSuccess: onOk, onError: onErr });
    } else {
      createRecipe.mutate(values, { onSuccess: onOk, onError: onErr });
    }
  };

  if (isEdit && isLoading) {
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
      <Stack.Screen options={{ title: isEdit ? 'Edit recipe' : 'New recipe' }} />

      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl }}>
        <TextField label="Name *" value={name} onChangeText={setName} placeholder="e.g. Beef Stir Fry" />

        <TextField
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="Optional"
          multiline
        />

        <SegmentedControl
          label="Meal type"
          value={mealType}
          onChange={setMealType}
          options={MEAL_TYPES.map((meal) => ({ label: mealTypeLabel[meal], value: meal }))}
        />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <TextField label="Servings *" value={servings} onChangeText={setServings} keyboardType="numeric" />
          </View>

          <View style={{ flex: 1 }}>
            <TextField label="Prep (min)" value={prep} onChangeText={setPrep} keyboardType="numeric" />
          </View>

          <View style={{ flex: 1 }}>
            <TextField label="Cook (min)" value={cook} onChangeText={setCook} keyboardType="numeric" />
          </View>
        </View>

        <SegmentedControl
          label="Effort"
          value={effort}
          onChange={setEffort}
          options={EFFORT_LEVELS.map((level) => ({ label: effortLabel[level], value: level }))}
        />

        <TextField label="Main protein" value={protein} onChangeText={setProtein} placeholder="e.g. chicken" />

        <Text style={[styles.group, { color: t.text }]}>Macros (per serve)</Text>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <TextField label="Cal" value={cal} onChangeText={setCal} keyboardType="numeric" />
          </View>

          <View style={{ flex: 1 }}>
            <TextField label="Protein g" value={pro} onChangeText={setPro} keyboardType="numeric" />
          </View>

          <View style={{ flex: 1 }}>
            <TextField label="Carbs g" value={carb} onChangeText={setCarb} keyboardType="numeric" />
          </View>

          <View style={{ flex: 1 }}>
            <TextField label="Fat g" value={fat} onChangeText={setFat} keyboardType="numeric" />
          </View>
        </View>

        <Text style={[styles.group, { color: t.text }]}>Ingredients</Text>
        <RecipeIngredientsEditor value={stagedIngredients} onChange={setStagedIngredients} />

        <TextField label="Instructions" value={instructions} onChangeText={setInstructions} placeholder="Steps…" multiline />

        <TextField label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional" multiline />

        <Text style={[styles.group, { color: t.text }]}>Tags</Text>

        <View style={styles.chipRow}>
          {(tags ?? []).map((tag) => (
            <Chip
              key={tag.id}
              label={tag.name}
              colour={tag.colour}
              selected={tagIds.includes(tag.id)}
              onPress={() => toggleTag(tag.id)}
            />
          ))}
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <TextField value={newTag} onChangeText={setNewTag} placeholder="New tag name" />
          </View>

          <Button
            label="Add tag"
            variant="secondary"
            busy={createTag.isPending}
            onPress={addNewTag}
            style={{ paddingHorizontal: spacing.md }}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm }}>
          <Button label="Cancel" variant="secondary" style={{ flex: 1 }} onPress={() => router.back()} />

          <Button
            label={isEdit ? 'Save changes' : 'Create recipe'}
            style={{ flex: 1 }}
            busy={busy}
            disabled={!valid}
            onPress={onSave}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  group: { fontSize: font.size.lg, fontWeight: '600', marginTop: spacing.sm },
});
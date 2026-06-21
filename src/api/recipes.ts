import { supabase } from '@/src/lib/supabase';
import { useAuth } from '@/src/providers/AuthProvider';
import type {
    RecipeDetail,
    RecipeIngredientInput,
    RecipeInput,
    RecipeListItem,
    Tag,
} from '@/src/types/recipes';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { recipeKeys, tagKeys } from './queryKeys';

const LIST_SELECT = `
  id, name, description, meal_type, servings, prep_time, cook_time,
  effort_level, main_protein,
  calories_per_serve, protein_per_serve, carbs_per_serve, fat_per_serve,
  recipe_tags ( tags ( id, name, colour ) ),
  user_recipe_favourites ( id )
`;

const DETAIL_SELECT = `
  ${LIST_SELECT},
  instructions, notes,
  recipe_ingredients (
    id, ingredient_id, amount, unit_code, notes, is_optional,
    ingredients ( name, default_category, is_pantry_staple ),
    units ( label )
  ),
  recipe_ratings (
    user_id, rating, would_make_again, notes,
    profiles ( display_name, colour )
  )
`;

function mapList(row: any): RecipeListItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? null,
    mealType: row.meal_type ?? null,
    servings: row.servings,
    prepTime: row.prep_time ?? null,
    cookTime: row.cook_time ?? null,
    effortLevel: row.effort_level ?? null,
    mainProtein: row.main_protein ?? null,
    caloriesPerServe: row.calories_per_serve ?? null,
    proteinPerServe: row.protein_per_serve ?? null,
    carbsPerServe: row.carbs_per_serve ?? null,
    fatPerServe: row.fat_per_serve ?? null,
    tags: (row.recipe_tags ?? [])
      .map((recipeTag: any) => recipeTag.tags)
      .filter(Boolean)
      .map((tag: any) => ({
        id: tag.id,
        name: tag.name,
        colour: tag.colour ?? null,
      })),
    isFavourite: (row.user_recipe_favourites ?? []).length > 0,
  };
}

function mapDetail(row: any): RecipeDetail {
  return {
    ...mapList(row),
    instructions: row.instructions ?? null,
    notes: row.notes ?? null,
    ingredients: (row.recipe_ingredients ?? []).map((recipeIngredient: any) => ({
      id: recipeIngredient.id,
      ingredientId: recipeIngredient.ingredient_id,
      name: recipeIngredient.ingredients?.name ?? 'Unknown',
      amount: recipeIngredient.amount ?? null,
      unitCode: recipeIngredient.unit_code ?? null,
      unitLabel: recipeIngredient.units?.label ?? null,
      isOptional: !!recipeIngredient.is_optional,
      category: recipeIngredient.ingredients?.default_category ?? null,
      isPantryStaple: !!recipeIngredient.ingredients?.is_pantry_staple,
      notes: recipeIngredient.notes ?? null,
    })),
    ratings: (row.recipe_ratings ?? []).map((rating: any) => ({
      userId: rating.user_id,
      displayName: rating.profiles?.display_name ?? null,
      colour: rating.profiles?.colour ?? null,
      rating: rating.rating ?? null,
      wouldMakeAgain: rating.would_make_again ?? null,
      notes: rating.notes ?? null,
    })),
  };
}

async function getHouseholdId(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from('household_members')
    .select('household_id')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data?.household_id) throw new Error('No household found for this user.');

  return data.household_id as string;
}

async function syncTags(recipeId: string, tagIds: string[]): Promise<void> {
  const { error: deleteError } = await supabase
    .from('recipe_tags')
    .delete()
    .eq('recipe_id', recipeId);

  if (deleteError) throw deleteError;

  if (tagIds.length) {
    const { error: insertError } = await supabase
      .from('recipe_tags')
      .insert(tagIds.map((tag_id) => ({ recipe_id: recipeId, tag_id })));

    if (insertError) throw insertError;
  }
}

async function syncRecipeIngredients(
  recipeId: string,
  rows: RecipeIngredientInput[]
): Promise<void> {
  const { error: deleteError } = await supabase
    .from('recipe_ingredients')
    .delete()
    .eq('recipe_id', recipeId);

  if (deleteError) throw deleteError;

  if (rows.length) {
    const { error: insertError } = await supabase.from('recipe_ingredients').insert(
      rows.map((row) => ({
        recipe_id: recipeId,
        ingredient_id: row.ingredientId,
        amount: row.amount,
        unit_code: row.unitCode,
        is_optional: row.isOptional,
        notes: row.notes,
      }))
    );

    if (insertError) throw insertError;
  }
}

function inputToRow(values: RecipeInput) {
  return {
    name: values.name.trim(),
    description: values.description,
    meal_type: values.mealType,
    servings: values.servings,
    prep_time: values.prepTime,
    cook_time: values.cookTime,
    effort_level: values.effortLevel,
    main_protein: values.mainProtein,
    instructions: values.instructions,
    notes: values.notes,
    calories_per_serve: values.caloriesPerServe,
    protein_per_serve: values.proteinPerServe,
    carbs_per_serve: values.carbsPerServe,
    fat_per_serve: values.fatPerServe,
  };
}

export function useRecipes() {
  const { session } = useAuth();

  return useQuery({
    queryKey: recipeKeys.list(),
    enabled: !!session,
    queryFn: async (): Promise<RecipeListItem[]> => {
      const { data, error } = await supabase
        .from('recipes')
        .select(LIST_SELECT)
        .is('deleted_at', null)
        .order('name');

      if (error) throw error;

      return (data as any[]).map(mapList);
    },
  });
}

export function useRecipe(id?: string) {
  const { session } = useAuth();

  return useQuery({
    queryKey: recipeKeys.detail(id),
    enabled: !!session && !!id,
    queryFn: async (): Promise<RecipeDetail | null> => {
      const { data, error } = await supabase
        .from('recipes')
        .select(DETAIL_SELECT)
        .eq('id', id!)
        .is('deleted_at', null)
        .maybeSingle();

      if (error) throw error;

      return data ? mapDetail(data) : null;
    },
  });
}

export function useTags() {
  const { session } = useAuth();

  return useQuery({
    queryKey: tagKeys.all,
    enabled: !!session,
    queryFn: async (): Promise<Tag[]> => {
      const { data, error } = await supabase
        .from('tags')
        .select('id, name, colour')
        .order('name');

      if (error) throw error;

      return (data as any[]).map((tag) => ({
        id: tag.id,
        name: tag.name,
        colour: tag.colour ?? null,
      }));
    },
  });
}

export function useCreateRecipe() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async (values: RecipeInput): Promise<string> => {
      const userId = session!.user.id;
      const householdId = await getHouseholdId(userId);

      const { data, error } = await supabase
        .from('recipes')
        .insert({
          ...inputToRow(values),
          household_id: householdId,
          created_by_user_id: userId,
        })
        .select('id')
        .single();

      if (error) throw error;

      await syncTags(data.id as string, values.tagIds);
      await syncRecipeIngredients(data.id as string, values.ingredients);

      return data.id as string;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: recipeKeys.list() });
    },
  });
}

export function useUpdateRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: RecipeInput }) => {
      const { error } = await supabase
        .from('recipes')
        .update({
          ...inputToRow(values),
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;

      await syncTags(id, values.tagIds);
      await syncRecipeIngredients(id, values.ingredients);

      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: recipeKeys.list() });
      queryClient.invalidateQueries({ queryKey: recipeKeys.detail(id) });
    },
  });
}

export function useDeleteRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('recipes')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: recipeKeys.list() });
    },
  });
}

export function useToggleFavourite() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async ({ recipeId, isFavourite }: { recipeId: string; isFavourite: boolean }) => {
      const userId = session!.user.id;

      if (isFavourite) {
        const { error } = await supabase
          .from('user_recipe_favourites')
          .delete()
          .eq('recipe_id', recipeId)
          .eq('user_id', userId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_recipe_favourites')
          .insert({ recipe_id: recipeId, user_id: userId });

        if (error) throw error;
      }

      return recipeId;
    },
    onSuccess: (recipeId) => {
      queryClient.invalidateQueries({ queryKey: recipeKeys.list() });
      queryClient.invalidateQueries({ queryKey: recipeKeys.detail(recipeId) });
    },
  });
}

export function useUpsertRating() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async (args: {
      recipeId: string;
      rating: number | null;
      wouldMakeAgain: boolean | null;
      notes: string | null;
    }) => {
      const userId = session!.user.id;

      const { error } = await supabase
        .from('recipe_ratings')
        .upsert(
          {
            recipe_id: args.recipeId,
            user_id: userId,
            rating: args.rating,
            would_make_again: args.wouldMakeAgain,
            notes: args.notes,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'recipe_id,user_id' }
        );

      if (error) throw error;

      return args.recipeId;
    },
    onSuccess: (recipeId) => {
      queryClient.invalidateQueries({ queryKey: recipeKeys.detail(recipeId) });
    },
  });
}

export function useCreateTag() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async ({ name, colour }: { name: string; colour: string | null }): Promise<Tag> => {
      const householdId = await getHouseholdId(session!.user.id);

      const { data, error } = await supabase
        .from('tags')
        .insert({
          household_id: householdId,
          name: name.trim(),
          colour,
        })
        .select('id, name, colour')
        .single();

      if (error) throw error;

      return {
        id: data.id,
        name: data.name,
        colour: data.colour ?? null,
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tagKeys.all });
    },
  });
}
import { groceryKeys } from '@/src/api/queryKeys';
import { supabase } from '@/src/lib/supabase';
import { useAuth } from '@/src/providers/AuthProvider';
import type {
    GeneratedGroceryItem,
    GroceryBreakdownLine,
    GroceryCheckMarker,
    GroceryItem,
    ManualGroceryInput,
    ManualGroceryItem,
} from '@/src/types/grocery';
import type { IngredientCategory } from '@/src/types/ingredients';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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

function scaleAmount(
  amount: number | null,
  plannedServings: number,
  recipeServings: number
): number | null {
  if (amount == null) return null;
  if (!Number.isFinite(amount)) return null;
  if (!Number.isFinite(plannedServings) || plannedServings <= 0) return amount;
  if (!Number.isFinite(recipeServings) || recipeServings <= 0) return amount;

  const scaled = amount * (plannedServings / recipeServings);

  return Number(scaled.toFixed(2));
}

function mapMarker(row: any): GroceryCheckMarker {
  return {
    id: row.id,
    ingredientId: row.ingredient_id ?? null,
    name: row.name,
    checked: !!row.checked,
    source: row.source,
    manuallyAdded: !!row.manually_added,
  };
}

export function useGroceryWeek(weekStartDate: string) {
  const { session } = useAuth();

  return useQuery({
    queryKey: groceryKeys.week(weekStartDate),
    enabled: !!session && !!weekStartDate,
    queryFn: async (): Promise<GroceryItem[]> => {
      const householdId = await getHouseholdId(session!.user.id);

      const { data: markerRows, error: markerError } = await supabase
        .from('grocery_items')
        .select('id, ingredient_id, name, checked, source, manually_added, category')
        .eq('household_id', householdId)
        .eq('week_start_date', weekStartDate)
        .order('created_at');

      if (markerError) throw markerError;

      const markers = (markerRows as any[]).map(mapMarker);
      const generatedCheckedByIngredient = new Map<string, boolean>();

      for (const row of markerRows as any[]) {
        if (row.source === 'generated' && row.ingredient_id) {
          generatedCheckedByIngredient.set(row.ingredient_id, !!row.checked);
        }
      }

      const manualItems: ManualGroceryItem[] = (markerRows as any[])
        .filter((row) => row.source === 'manual' || row.manually_added)
        .map((row) => ({
          key: `manual-${row.id}`,
          id: row.id,
          source: 'manual',
          name: row.name,
          category: (row.category ?? null) as IngredientCategory | null,
          checked: !!row.checked,
        }));

      const { data: planRows, error: planError } = await supabase
        .from('plan_items')
        .select(
          `
          id, planned_servings, servings_applicable,
          recipes (
            id, name, servings, deleted_at,
            recipe_ingredients (
              id, amount, unit_code, notes, is_optional,
              ingredients (
                id, name, default_category, is_pantry_staple
              ),
              units (
                label
              )
            )
          )
        `
        )
        .eq('household_id', householdId)
        .eq('week_start_date', weekStartDate)
        .eq('entry_kind', 'recipe')
        .not('recipe_id', 'is', null);

      if (planError) throw planError;

      const generatedByIngredient = new Map<string, GeneratedGroceryItem>();

      for (const plan of planRows as any[]) {
        if (plan.servings_applicable === false) continue;

        const recipe = plan.recipes;
        if (!recipe) continue;

        const recipeServings = Number(recipe.servings ?? 1);
        const plannedServings = Number(plan.planned_servings ?? 1);

        for (const recipeIngredient of recipe.recipe_ingredients ?? []) {
          const ingredient = recipeIngredient.ingredients;
          if (!ingredient?.id) continue;

          const ingredientId = ingredient.id as string;
          const amount =
            recipeIngredient.amount == null ? null : Number(recipeIngredient.amount);

          const line: GroceryBreakdownLine = {
            planItemId: plan.id,
            recipeId: recipe.id,
            recipeName: recipe.name,
            recipeServings,
            plannedServings,
            amount,
            scaledAmount: scaleAmount(amount, plannedServings, recipeServings),
            unitCode: recipeIngredient.unit_code ?? null,
            unitLabel: recipeIngredient.units?.label ?? null,
            isOptional: !!recipeIngredient.is_optional,
            notes: recipeIngredient.notes ?? null,
          };

          const existing = generatedByIngredient.get(ingredientId);

          if (existing) {
            existing.breakdown.push(line);
          } else {
            generatedByIngredient.set(ingredientId, {
              key: `generated-${ingredientId}`,
              source: 'generated',
              ingredientId,
              name: ingredient.name,
              category: (ingredient.default_category ?? null) as IngredientCategory | null,
              isPantryStaple: !!ingredient.is_pantry_staple,
              checked: generatedCheckedByIngredient.get(ingredientId) ?? false,
              breakdown: [line],
            });
          }
        }
      }

      return [
        ...Array.from(generatedByIngredient.values()).sort((a, b) =>
          a.name.localeCompare(b.name)
        ),
        ...manualItems.sort((a, b) => a.name.localeCompare(b.name)),
      ];
    },
  });
}

export function useToggleGeneratedGroceryItem() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async ({
      weekStartDate,
      ingredientId,
      name,
      category,
      checked,
    }: {
      weekStartDate: string;
      ingredientId: string;
      name: string;
      category: IngredientCategory | null;
      checked: boolean;
    }): Promise<void> => {
      const householdId = await getHouseholdId(session!.user.id);

      const { error } = await supabase
        .from('grocery_items')
        .upsert(
          {
            household_id: householdId,
            week_start_date: weekStartDate,
            ingredient_id: ingredientId,
            name,
            category,
            source: 'generated',
            manually_added: false,
            checked,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'household_id,week_start_date,ingredient_id' }
        );

      if (error) throw error;
    },
    onSuccess: (_data, values) => {
      queryClient.invalidateQueries({ queryKey: groceryKeys.week(values.weekStartDate) });
    },
  });
}

export function useAddManualGroceryItem() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async (values: ManualGroceryInput): Promise<string> => {
      const householdId = await getHouseholdId(session!.user.id);

      const { data, error } = await supabase
        .from('grocery_items')
        .insert({
          household_id: householdId,
          week_start_date: values.weekStartDate,
          ingredient_id: null,
          name: values.name.trim(),
          category: values.category,
          source: 'manual',
          manually_added: true,
          checked: false,
        })
        .select('id')
        .single();

      if (error) throw error;

      return data.id as string;
    },
    onSuccess: (_id, values) => {
      queryClient.invalidateQueries({ queryKey: groceryKeys.week(values.weekStartDate) });
    },
  });
}

export function useToggleManualGroceryItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      weekStartDate,
      checked,
    }: {
      id: string;
      weekStartDate: string;
      checked: boolean;
    }): Promise<string> => {
      const { error } = await supabase
        .from('grocery_items')
        .update({
          checked,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;

      return id;
    },
    onSuccess: (_id, values) => {
      queryClient.invalidateQueries({ queryKey: groceryKeys.week(values.weekStartDate) });
    },
  });
}

export function useDeleteManualGroceryItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
    }: {
      id: string;
      weekStartDate: string;
    }): Promise<string> => {
      const { error } = await supabase.from('grocery_items').delete().eq('id', id);

      if (error) throw error;

      return id;
    },
    onSuccess: (_id, values) => {
      queryClient.invalidateQueries({ queryKey: groceryKeys.week(values.weekStartDate) });
    },
  });
}
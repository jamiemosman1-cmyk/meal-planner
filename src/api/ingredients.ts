import { normalise } from '@/src/lib/similarity';
import { supabase } from '@/src/lib/supabase';
import { useAuth } from '@/src/providers/AuthProvider';
import type {
    IngredientCategory,
    IngredientWithAliases,
    Unit,
    UnitDimension,
} from '@/src/types/ingredients';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ingredientKeys, recipeKeys, unitKeys } from './queryKeys';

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

export function useUnits() {
  const { session } = useAuth();

  return useQuery({
    queryKey: unitKeys.all,
    enabled: !!session,
    staleTime: 1000 * 60 * 60,
    queryFn: async (): Promise<Unit[]> => {
      const { data, error } = await supabase
        .from('units')
        .select('code, label, dimension, to_base_factor');

      if (error) throw error;

      return (data as any[]).map((unit) => ({
        code: unit.code,
        label: unit.label,
        dimension: unit.dimension as UnitDimension,
        toBaseFactor: Number(unit.to_base_factor),
      }));
    },
  });
}

export function useIngredients() {
  const { session } = useAuth();

  return useQuery({
    queryKey: ingredientKeys.all,
    enabled: !!session,
    queryFn: async (): Promise<IngredientWithAliases[]> => {
      const { data, error } = await supabase
        .from('ingredients')
        .select('id, name, standardised_name, default_category, is_pantry_staple, ingredient_aliases ( alias )')
        .order('name');

      if (error) throw error;

      return (data as any[]).map((row) => ({
        id: row.id,
        name: row.name,
        standardisedName: row.standardised_name ?? null,
        category: (row.default_category ?? null) as IngredientCategory | null,
        isPantryStaple: !!row.is_pantry_staple,
        aliases: (row.ingredient_aliases ?? []).map((aliasRow: any) => aliasRow.alias),
      }));
    },
  });
}

export function useCreateIngredient() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async (args: {
      name: string;
      category: IngredientCategory | null;
      isPantryStaple: boolean;
    }): Promise<IngredientWithAliases> => {
      const householdId = await getHouseholdId(session!.user.id);

      const { data, error } = await supabase
        .from('ingredients')
        .insert({
          household_id: householdId,
          name: args.name.trim(),
          standardised_name: normalise(args.name),
          default_category: args.category,
          is_pantry_staple: args.isPantryStaple,
        })
        .select('id, name, standardised_name, default_category, is_pantry_staple')
        .single();

      if (error) throw error;

      return {
        id: data.id,
        name: data.name,
        standardisedName: data.standardised_name ?? null,
        category: (data.default_category ?? null) as IngredientCategory | null,
        isPantryStaple: !!data.is_pantry_staple,
        aliases: [],
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ingredientKeys.all });
    },
  });
}

export function useUpdateIngredient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      id: string;
      name: string;
      category: IngredientCategory | null;
      isPantryStaple: boolean;
    }): Promise<void> => {
      const { error } = await supabase
        .from('ingredients')
        .update({
          name: args.name.trim(),
          standardised_name: normalise(args.name),
          default_category: args.category,
          is_pantry_staple: args.isPantryStaple,
          updated_at: new Date().toISOString(),
        })
        .eq('id', args.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ingredientKeys.all });
      queryClient.invalidateQueries({ queryKey: recipeKeys.all });
    },
  });
}
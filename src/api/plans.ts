import { supabase } from '@/src/lib/supabase';
import { useAuth } from '@/src/providers/AuthProvider';
import type {
    AssignmentType,
    EntryKind,
    PlanItem,
    PlanItemInput,
    TextCategory,
    WeeklyPlanStatus,
} from '@/src/types/plans';
import type { MealType } from '@/src/types/recipes';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { planKeys } from './queryKeys';

export interface PlanMember {
  userId: string;
  displayName: string | null;
  email: string | null;
  colour: string | null;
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

function mapPlanItem(row: any): PlanItem {
  return {
    id: row.id,
    householdId: row.household_id,
    weekStartDate: row.week_start_date,
    dayOfWeek: row.day_of_week,
    mealType: row.meal_type as MealType,
    assignmentType: row.assignment_type as AssignmentType,
    assignedToUserId: row.assigned_to_user_id ?? null,
    entryKind: row.entry_kind as EntryKind,
    recipeId: row.recipe_id ?? null,
    recipe: row.recipes
      ? {
          id: row.recipes.id,
          name: row.recipes.name,
          servings: row.recipes.servings,
          deletedAt: row.recipes.deleted_at ?? null,
          caloriesPerServe: row.recipes.calories_per_serve ?? null,
          proteinPerServe: row.recipes.protein_per_serve ?? null,
          carbsPerServe: row.recipes.carbs_per_serve ?? null,
          fatPerServe: row.recipes.fat_per_serve ?? null,
        }
      : null,
    textCategory: (row.text_category ?? null) as TextCategory | null,
    title: row.title ?? null,
    notes: row.notes ?? null,
    plannedServings: Number(row.planned_servings),
    servingsApplicable: row.servings_applicable ?? true,
    manualCalories: row.manual_calories ?? null,
    manualProtein: row.manual_protein ?? null,
    manualCarbs: row.manual_carbs ?? null,
    manualFat: row.manual_fat ?? null,
    isMealPrep: !!row.is_meal_prep,
    prepDate: row.prep_date ?? null,
    prepCompletedAt: row.prep_completed_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapWeeklyPlanStatus(row: any): WeeklyPlanStatus {
  return {
    id: row.id,
    householdId: row.household_id,
    weekStartDate: row.week_start_date,
    isComplete: !!row.is_complete,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function inputToRow(values: PlanItemInput) {
  return {
    week_start_date: values.weekStartDate,
    day_of_week: values.dayOfWeek,
    meal_type: values.mealType,
    assignment_type: values.assignmentType,
    assigned_to_user_id: values.assignmentType === 'individual' ? values.assignedToUserId : null,
    entry_kind: values.entryKind,
    recipe_id: values.entryKind === 'recipe' ? values.recipeId : null,
    text_category: values.entryKind === 'text' ? values.textCategory : null,
    title: values.entryKind === 'text' ? values.title : null,
    notes: values.notes,
    planned_servings: values.plannedServings,
    servings_applicable: values.servingsApplicable,
    manual_calories: values.entryKind === 'text' ? values.manualCalories : null,
    manual_protein: values.entryKind === 'text' ? values.manualProtein : null,
    manual_carbs: values.entryKind === 'text' ? values.manualCarbs : null,
    manual_fat: values.entryKind === 'text' ? values.manualFat : null,
    is_meal_prep: values.isMealPrep,
    prep_date: values.isMealPrep ? values.prepDate : null,
    prep_completed_at: values.isMealPrep ? values.prepCompletedAt : null,
  };
}

export function usePlanWeek(weekStartDate: string) {
  const { session } = useAuth();

  return useQuery({
    queryKey: planKeys.week(weekStartDate),
    enabled: !!session && !!weekStartDate,
    queryFn: async (): Promise<PlanItem[]> => {
      const userId = session!.user.id;
      const householdId = await getHouseholdId(userId);

      const { data, error } = await supabase
        .from('plan_items')
        .select(
          `
          id, household_id, week_start_date, day_of_week, meal_type,
          assignment_type, assigned_to_user_id, entry_kind, recipe_id,
          text_category, title, notes, planned_servings, servings_applicable,
          manual_calories, manual_protein, manual_carbs, manual_fat,
          is_meal_prep, prep_date, prep_completed_at,
          created_at, updated_at,
          recipes (
            id, name, servings, deleted_at,
            calories_per_serve, protein_per_serve, carbs_per_serve, fat_per_serve
          )
        `
        )
        .eq('household_id', householdId)
        .eq('week_start_date', weekStartDate)
        .order('day_of_week')
        .order('meal_type')
        .order('created_at');

      if (error) throw error;

      return (data as any[]).map(mapPlanItem);
    },
  });
}

export function usePlanMembers() {
  const { session } = useAuth();

  return useQuery({
    queryKey: ['plan-members', session?.user.id],
    enabled: !!session,
    queryFn: async (): Promise<PlanMember[]> => {
      const householdId = await getHouseholdId(session!.user.id);

      const { data, error } = await supabase
        .from('household_members')
        .select(
          `
          user_id,
          profiles ( id, email, display_name, colour )
        `
        )
        .eq('household_id', householdId)
        .order('role');

      if (error) throw error;

      return (data as any[]).map((row) => ({
        userId: row.user_id,
        email: row.profiles?.email ?? null,
        displayName: row.profiles?.display_name ?? null,
        colour: row.profiles?.colour ?? null,
      }));
    },
  });
}

export function useWeeklyPlanStatus(weekStartDate: string) {
  const { session } = useAuth();

  return useQuery({
    queryKey: [...planKeys.week(weekStartDate), 'status'],
    enabled: !!session && !!weekStartDate,
    queryFn: async (): Promise<WeeklyPlanStatus | null> => {
      const householdId = await getHouseholdId(session!.user.id);

      const { data, error } = await supabase
        .from('weekly_plan_status')
        .select('id, household_id, week_start_date, is_complete, created_at, updated_at')
        .eq('household_id', householdId)
        .eq('week_start_date', weekStartDate)
        .maybeSingle();

      if (error) throw error;

      return data ? mapWeeklyPlanStatus(data) : null;
    },
  });
}

export function useNextWeekPlanSummary(nextWeekStartDate: string) {
  const { session } = useAuth();

  return useQuery({
    queryKey: [...planKeys.week(nextWeekStartDate), 'summary'],
    enabled: !!session && !!nextWeekStartDate,
    queryFn: async (): Promise<{ itemCount: number; status: WeeklyPlanStatus | null }> => {
      const householdId = await getHouseholdId(session!.user.id);

      const { count, error: countError } = await supabase
        .from('plan_items')
        .select('id', { count: 'exact', head: true })
        .eq('household_id', householdId)
        .eq('week_start_date', nextWeekStartDate);

      if (countError) throw countError;

      const { data, error: statusError } = await supabase
        .from('weekly_plan_status')
        .select('id, household_id, week_start_date, is_complete, created_at, updated_at')
        .eq('household_id', householdId)
        .eq('week_start_date', nextWeekStartDate)
        .maybeSingle();

      if (statusError) throw statusError;

      return {
        itemCount: count ?? 0,
        status: data ? mapWeeklyPlanStatus(data) : null,
      };
    },
  });
}

export function useUpcomingMealPrepTasks(startDate: string, endDate: string) {
  const { session } = useAuth();

  return useQuery({
    queryKey: ['meal-prep-tasks', session?.user.id, startDate, endDate],
    enabled: !!session && !!startDate && !!endDate,
    queryFn: async (): Promise<PlanItem[]> => {
      const householdId = await getHouseholdId(session!.user.id);

      const { data, error } = await supabase
        .from('plan_items')
        .select(
          `
          id, household_id, week_start_date, day_of_week, meal_type,
          assignment_type, assigned_to_user_id, entry_kind, recipe_id,
          text_category, title, notes, planned_servings, servings_applicable,
          manual_calories, manual_protein, manual_carbs, manual_fat,
          is_meal_prep, prep_date, prep_completed_at,
          created_at, updated_at,
          recipes (
            id, name, servings, deleted_at,
            calories_per_serve, protein_per_serve, carbs_per_serve, fat_per_serve
          )
        `
        )
        .eq('household_id', householdId)
        .eq('is_meal_prep', true)
        .is('prep_completed_at', null)
        .gte('prep_date', startDate)
        .lte('prep_date', endDate)
        .order('prep_date')
        .order('created_at');

      if (error) throw error;

      return (data as any[]).map(mapPlanItem);
    },
  });
}

export function useCreatePlanItem() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async (values: PlanItemInput): Promise<string> => {
      const userId = session!.user.id;
      const householdId = await getHouseholdId(userId);

      const { data, error } = await supabase
        .from('plan_items')
        .insert({
          ...inputToRow(values),
          household_id: householdId,
          created_by_user_id: userId,
        })
        .select('id')
        .single();

      if (error) throw error;

      return data.id as string;
    },
    onSuccess: (_id, values) => {
      queryClient.invalidateQueries({ queryKey: planKeys.week(values.weekStartDate) });
    },
  });
}

export function useUpdatePlanItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: PlanItemInput }): Promise<string> => {
      const { error } = await supabase
        .from('plan_items')
        .update({
          ...inputToRow(values),
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;

      return id;
    },
    onSuccess: (_id, args) => {
      queryClient.invalidateQueries({ queryKey: planKeys.week(args.values.weekStartDate) });
      queryClient.invalidateQueries({ queryKey: ['meal-prep-tasks'] });
    },
  });
}

export function useDeletePlanItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id }: { id: string; weekStartDate: string }): Promise<string> => {
      const { error } = await supabase.from('plan_items').delete().eq('id', id);

      if (error) throw error;

      return id;
    },
    onSuccess: (_id, args) => {
      queryClient.invalidateQueries({ queryKey: planKeys.week(args.weekStartDate) });
      queryClient.invalidateQueries({ queryKey: ['meal-prep-tasks'] });
    },
  });
}

export function useToggleWeeklyPlanComplete() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async ({
      weekStartDate,
      isComplete,
    }: {
      weekStartDate: string;
      isComplete: boolean;
    }): Promise<void> => {
      const householdId = await getHouseholdId(session!.user.id);

      const { error } = await supabase
        .from('weekly_plan_status')
        .upsert(
          {
            household_id: householdId,
            week_start_date: weekStartDate,
            is_complete: isComplete,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'household_id,week_start_date' }
        );

      if (error) throw error;
    },
    onSuccess: (_data, values) => {
      queryClient.invalidateQueries({ queryKey: [...planKeys.week(values.weekStartDate), 'status'] });
      queryClient.invalidateQueries({ queryKey: [...planKeys.week(values.weekStartDate), 'summary'] });
    },
  });
}

export function useToggleMealPrepComplete() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      completed,
    }: {
      id: string;
      weekStartDate: string;
      completed: boolean;
    }): Promise<string> => {
      const { error } = await supabase
        .from('plan_items')
        .update({
          prep_completed_at: completed ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;

      return id;
    },
    onSuccess: (_id, args) => {
      queryClient.invalidateQueries({ queryKey: planKeys.week(args.weekStartDate) });
      queryClient.invalidateQueries({ queryKey: ['meal-prep-tasks'] });
    },
  });
}
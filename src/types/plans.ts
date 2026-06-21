import type { MealType } from '@/src/types/recipes';

export type AssignmentType = 'individual' | 'shared' | 'household';
export type EntryKind = 'recipe' | 'text';

export type TextCategory = 'takeaway' | 'eating_out' | 'social_plans' | 'event' | 'other';

export const DAYS = [
  { dayOfWeek: 1, label: 'Monday', short: 'Mon' },
  { dayOfWeek: 2, label: 'Tuesday', short: 'Tue' },
  { dayOfWeek: 3, label: 'Wednesday', short: 'Wed' },
  { dayOfWeek: 4, label: 'Thursday', short: 'Thu' },
  { dayOfWeek: 5, label: 'Friday', short: 'Fri' },
  { dayOfWeek: 6, label: 'Saturday', short: 'Sat' },
  { dayOfWeek: 7, label: 'Sunday', short: 'Sun' },
] as const;

export const PLAN_MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const textCategoryLabel: Record<TextCategory, string> = {
  takeaway: 'Takeaway',
  eating_out: 'Eating out',
  social_plans: 'Social plans',
  event: 'Event',
  other: 'Other',
};

export const TEXT_CATEGORIES: TextCategory[] = [
  'takeaway',
  'eating_out',
  'social_plans',
  'event',
  'other',
];

export const textCategoryColours: Partial<Record<TextCategory, string>> = {
  takeaway: '#ef4444',
  eating_out: '#f97316',
  social_plans: '#f97316',
};

export interface PlanRecipeSummary {
  id: string;
  name: string;
  servings: number;
  deletedAt: string | null;
  caloriesPerServe: number | null;
  proteinPerServe: number | null;
  carbsPerServe: number | null;
  fatPerServe: number | null;
}

export interface PlanItem {
  id: string;
  householdId: string;
  weekStartDate: string;
  dayOfWeek: number;
  mealType: MealType;
  assignmentType: AssignmentType;
  assignedToUserId: string | null;
  entryKind: EntryKind;
  recipeId: string | null;
  recipe: PlanRecipeSummary | null;
  textCategory: TextCategory | null;
  title: string | null;
  notes: string | null;
  plannedServings: number;
  servingsApplicable: boolean;
  manualCalories: number | null;
  manualProtein: number | null;
  manualCarbs: number | null;
  manualFat: number | null;
  isMealPrep: boolean;
  prepDate: string | null;
  prepCompletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlanItemInput {
  weekStartDate: string;
  dayOfWeek: number;
  mealType: MealType;
  assignmentType: AssignmentType;
  assignedToUserId: string | null;
  entryKind: EntryKind;
  recipeId: string | null;
  textCategory: TextCategory | null;
  title: string | null;
  notes: string | null;
  plannedServings: number;
  servingsApplicable: boolean;
  manualCalories: number | null;
  manualProtein: number | null;
  manualCarbs: number | null;
  manualFat: number | null;
  isMealPrep: boolean;
  prepDate: string | null;
  prepCompletedAt: string | null;
}

export interface WeeklyPlanStatus {
  id: string;
  householdId: string;
  weekStartDate: string;
  isComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  entriesWithMacros: number;
  entriesMissingMacros: number;
}

export function emptyMacroTotals(): MacroTotals {
  return {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    entriesWithMacros: 0,
    entriesMissingMacros: 0,
  };
}

export function macroLabel(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
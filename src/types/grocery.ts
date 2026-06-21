import type { IngredientCategory } from '@/src/types/ingredients';

export type GrocerySource = 'generated' | 'manual';

export interface GroceryBreakdownLine {
  planItemId: string;
  recipeId: string;
  recipeName: string;
  recipeServings: number;
  plannedServings: number;
  amount: number | null;
  scaledAmount: number | null;
  unitCode: string | null;
  unitLabel: string | null;
  isOptional: boolean;
  notes: string | null;
}

export interface GeneratedGroceryItem {
  key: string;
  source: 'generated';
  ingredientId: string;
  name: string;
  category: IngredientCategory | null;
  isPantryStaple: boolean;
  checked: boolean;
  breakdown: GroceryBreakdownLine[];
}

export interface ManualGroceryItem {
  key: string;
  id: string;
  source: 'manual';
  name: string;
  category: IngredientCategory | null;
  checked: boolean;
}

export type GroceryItem = GeneratedGroceryItem | ManualGroceryItem;

export interface GroceryCheckMarker {
  id: string;
  ingredientId: string | null;
  name: string;
  checked: boolean;
  source: GrocerySource;
  manuallyAdded: boolean;
}

export interface ManualGroceryInput {
  weekStartDate: string;
  name: string;
  category: IngredientCategory | null;
}

export const groceryCategoryLabel: Record<IngredientCategory | 'uncategorised', string> = {
  produce: 'Produce',
  meat_seafood: 'Meat / Seafood',
  dairy: 'Dairy',
  frozen: 'Frozen',
  pantry: 'Pantry',
  spices: 'Spices',
  bakery: 'Bakery',
  drinks: 'Drinks',
  household_other: 'Household / Other',
  uncategorised: 'Uncategorised',
};
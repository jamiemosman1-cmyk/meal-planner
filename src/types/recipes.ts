export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type EffortLevel = 'low' | 'medium' | 'high';

export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
export const EFFORT_LEVELS: EffortLevel[] = ['low', 'medium', 'high'];

export const mealTypeLabel: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

export const effortLabel: Record<EffortLevel, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export interface Tag {
  id: string;
  name: string;
  colour: string | null;
}

export interface RecipeIngredientView {
  id: string;
  ingredientId: string;
  name: string;
  amount: number | null;
  unitCode: string | null;
  unitLabel: string | null;
  isOptional: boolean;
  category: string | null;
  isPantryStaple: boolean;
  notes: string | null;
}

export interface RecipeRatingView {
  userId: string;
  displayName: string | null;
  colour: string | null;
  rating: number | null;
  wouldMakeAgain: boolean | null;
  notes: string | null;
}

export interface RecipeListItem {
  id: string;
  name: string;
  description: string | null;
  mealType: MealType | null;
  servings: number;
  prepTime: number | null;
  cookTime: number | null;
  effortLevel: EffortLevel | null;
  mainProtein: string | null;
  caloriesPerServe: number | null;
  proteinPerServe: number | null;
  carbsPerServe: number | null;
  fatPerServe: number | null;
  tags: Tag[];
  isFavourite: boolean;
}

export interface RecipeDetail extends RecipeListItem {
  instructions: string | null;
  notes: string | null;
  ingredients: RecipeIngredientView[];
  ratings: RecipeRatingView[];
}

export interface RecipeIngredientInput {
  ingredientId: string;
  name: string;
  amount: number | null;
  unitCode: string | null;
  isOptional: boolean;
  notes: string | null;
}

export interface RecipeInput {
  name: string;
  description: string | null;
  mealType: MealType;
  servings: number;
  prepTime: number | null;
  cookTime: number | null;
  effortLevel: EffortLevel;
  mainProtein: string | null;
  instructions: string | null;
  notes: string | null;
  caloriesPerServe: number | null;
  proteinPerServe: number | null;
  carbsPerServe: number | null;
  fatPerServe: number | null;
  tagIds: string[];
  ingredients: RecipeIngredientInput[];
}
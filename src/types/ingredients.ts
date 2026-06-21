export type IngredientCategory =
  | 'produce'
  | 'meat_seafood'
  | 'dairy'
  | 'frozen'
  | 'pantry'
  | 'spices'
  | 'bakery'
  | 'drinks'
  | 'household_other';

export const INGREDIENT_CATEGORIES: IngredientCategory[] = [
  'produce',
  'meat_seafood',
  'dairy',
  'frozen',
  'pantry',
  'spices',
  'bakery',
  'drinks',
  'household_other',
];

export const categoryLabel: Record<IngredientCategory, string> = {
  produce: 'Produce',
  meat_seafood: 'Meat / Seafood',
  dairy: 'Dairy',
  frozen: 'Frozen',
  pantry: 'Pantry',
  spices: 'Spices',
  bakery: 'Bakery',
  drinks: 'Drinks',
  household_other: 'Household / Other',
};

export type UnitDimension = 'mass' | 'volume' | 'count';

export const dimensionLabel: Record<UnitDimension, string> = {
  mass: 'Mass',
  volume: 'Volume',
  count: 'Count',
};

export interface Unit {
  code: string;
  label: string;
  dimension: UnitDimension;
  toBaseFactor: number;
}

export interface Ingredient {
  id: string;
  name: string;
  standardisedName: string | null;
  category: IngredientCategory | null;
  isPantryStaple: boolean;
}

export interface IngredientWithAliases extends Ingredient {
  aliases: string[];
}
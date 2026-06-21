export const recipeKeys = {
  all: ['recipes'] as const,
  list: () => [...recipeKeys.all, 'list'] as const,
  detail: (id?: string) => [...recipeKeys.all, 'detail', id] as const,
};

export const tagKeys = {
  all: ['tags'] as const,
};

export const householdKeys = {
  id: (userId?: string) => ['household-id', userId] as const,
};

export const profileKeys = {
  me: (userId?: string) => ['profile', 'me', userId] as const,
};

export const ingredientKeys = {
  all: ['ingredients'] as const,
};

export const unitKeys = {
  all: ['units'] as const,
};

export const planKeys = {
  all: ['plan-items'] as const,
  week: (weekStartDate?: string) => [...planKeys.all, 'week', weekStartDate] as const,
};

export const groceryKeys = {
  all: ['grocery'] as const,
  week: (weekStartDate?: string) => [...groceryKeys.all, 'week', weekStartDate] as const,
};

export const dashboardKeys = {
  all: ['dashboard'] as const,
  date: (dateKey?: string) => [...dashboardKeys.all, 'date', dateKey] as const,
};
import { supabase } from '@/src/lib/supabase';
import { useAuth } from '@/src/providers/AuthProvider';
import { useQuery } from '@tanstack/react-query';

export type HouseholdDebug = {
  userId: string;
  email: string | null;
  household: { id: string; name: string } | null;
  myColour: string | null;
  members: {
    user_id: string;
    display_name: string | null;
    colour: string | null;
    role: string;
  }[];
  counts: {
    recipes: number;
    ingredients: number;
    tags: number;
    units: number;
  };
  fetchedAt: string;
};

async function fetchHouseholdDebug(userId: string): Promise<HouseholdDebug> {
  const { data: membership, error: membershipError } = await supabase
    .from('household_members')
    .select('household_id, role, households(id, name)')
    .eq('user_id', userId)
    .maybeSingle();

  if (membershipError) throw membershipError;

const membershipRow = membership as any;
const householdId = membershipRow?.household_id ?? null;
const household = membershipRow?.households ?? null;

  const { data: me } = await supabase
    .from('profiles')
    .select('colour')
    .eq('id', userId)
    .maybeSingle();

  let members: HouseholdDebug['members'] = [];

  if (householdId) {
    const { data: memberRows, error: memberError } = await supabase
      .from('household_members')
      .select('user_id, role, profiles(display_name, colour)')
      .eq('household_id', householdId);

    if (memberError) throw memberError;

    members = (memberRows ?? []).map((row: any) => ({
      user_id: row.user_id,
      role: row.role,
      display_name: row.profiles?.display_name ?? null,
      colour: row.profiles?.colour ?? null,
    }));
  }

  const head = { count: 'exact' as const, head: true };

  const [recipes, ingredients, tags, units] = await Promise.all([
    supabase.from('recipes').select('*', head).is('deleted_at', null),
    supabase.from('ingredients').select('*', head),
    supabase.from('tags').select('*', head),
    supabase.from('units').select('*', head),
  ]);

  return {
    userId,
    email: null,
    household: household ? { id: household.id, name: household.name } : null,
    myColour: me?.colour ?? null,
    members,
    counts: {
      recipes: recipes.count ?? 0,
      ingredients: ingredients.count ?? 0,
      tags: tags.count ?? 0,
      units: units.count ?? 0,
    },
    fetchedAt: new Date().toLocaleTimeString(),
  };
}

export function useHousehold() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const email = session?.user.email ?? null;

  const query = useQuery({
    queryKey: ['household-debug', userId],
    queryFn: async () => {
      const result = await fetchHouseholdDebug(userId!);
      return { ...result, email };
    },
    enabled: !!userId,
  });

  return query;
}
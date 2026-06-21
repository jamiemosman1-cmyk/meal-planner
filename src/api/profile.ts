import { supabase } from '@/src/lib/supabase';
import { useAuth } from '@/src/providers/AuthProvider';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { profileKeys, recipeKeys } from './queryKeys';

export interface MyProfile {
  id: string;
  displayName: string | null;
  colour: string | null;
}

export interface ProfileInput {
  displayName: string;
  colour: string;
}

export function useMyProfile() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: profileKeys.me(userId),
    enabled: !!userId,
    queryFn: async (): Promise<MyProfile> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, colour')
        .eq('id', userId!)
        .single();

      if (error) throw error;

      return {
        id: data.id,
        displayName: data.display_name ?? null,
        colour: data.colour ?? null,
      };
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async (values: ProfileInput): Promise<void> => {
      const userId = session!.user.id;

      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: values.displayName.trim(),
          colour: values.colour,
        })
        .eq('id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      const userId = session?.user.id;

      queryClient.invalidateQueries({ queryKey: profileKeys.me(userId) });
      queryClient.invalidateQueries({ queryKey: ['household-debug'] });
      queryClient.invalidateQueries({ queryKey: recipeKeys.all });
    },
  });
}
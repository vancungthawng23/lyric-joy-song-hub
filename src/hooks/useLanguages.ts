import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Language {
  id: string;
  name: string;
}

export function useLanguages() {
  return useQuery({
    queryKey: ['languages'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('languages')
        .select('id, name')
        .order('name');
      if (error) throw error;
      return data as Language[];
    },
  });
}

export function useSongLanguages(songId: string | undefined) {
  return useQuery({
    queryKey: ['song-languages', songId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('song_languages')
        .select('language_id, languages(id, name)')
        .eq('song_id', songId!);
      if (error) throw error;
      return (data || []).map((sl: any) => sl.languages as Language);
    },
    enabled: !!songId,
  });
}

export function useManageSongLanguages(songId: string) {
  const queryClient = useQueryClient();

  const addLanguage = useMutation({
    mutationFn: async (languageId: string) => {
      const { error } = await supabase
        .from('song_languages')
        .insert({ song_id: songId, language_id: languageId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['song-languages', songId] });
    },
  });

  const removeLanguage = useMutation({
    mutationFn: async (languageId: string) => {
      const { error } = await supabase
        .from('song_languages')
        .delete()
        .eq('song_id', songId)
        .eq('language_id', languageId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['song-languages', songId] });
    },
  });

  const createAndAddLanguage = useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase
        .from('languages')
        .insert({ name })
        .select('id, name')
        .single();
      if (error) throw error;
      const { error: linkError } = await supabase
        .from('song_languages')
        .insert({ song_id: songId, language_id: data.id });
      if (linkError) throw linkError;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['languages'] });
      queryClient.invalidateQueries({ queryKey: ['song-languages', songId] });
    },
  });

  return { addLanguage, removeLanguage, createAndAddLanguage };
}

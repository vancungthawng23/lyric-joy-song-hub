import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Tag {
  id: string;
  name: string;
}

export function useTags() {
  return useQuery({
    queryKey: ['tags'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tags')
        .select('id, name')
        .order('name');
      if (error) throw error;
      return data as Tag[];
    },
  });
}

export function useSongTags(songId: string | undefined) {
  return useQuery({
    queryKey: ['song-tags', songId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('song_tags')
        .select('tag_id, tags(id, name)')
        .eq('song_id', songId!);
      if (error) throw error;
      return (data || []).map((st: any) => st.tags as Tag);
    },
    enabled: !!songId,
  });
}

export function useManageSongTags(songId: string) {
  const queryClient = useQueryClient();

  const addTag = useMutation({
    mutationFn: async (tagId: string) => {
      const { error } = await supabase
        .from('song_tags')
        .insert({ song_id: songId, tag_id: tagId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['song-tags', songId] });
    },
  });

  const removeTag = useMutation({
    mutationFn: async (tagId: string) => {
      const { error } = await supabase
        .from('song_tags')
        .delete()
        .eq('song_id', songId)
        .eq('tag_id', tagId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['song-tags', songId] });
    },
  });

  const createAndAddTag = useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase
        .from('tags')
        .insert({ name })
        .select('id, name')
        .single();
      if (error) throw error;
      // Now assign to song
      const { error: linkError } = await supabase
        .from('song_tags')
        .insert({ song_id: songId, tag_id: data.id });
      if (linkError) throw linkError;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      queryClient.invalidateQueries({ queryKey: ['song-tags', songId] });
    },
  });

  return { addTag, removeTag, createAndAddTag };
}

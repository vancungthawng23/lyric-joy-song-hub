import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Trash2, Tag } from 'lucide-react';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import { useAuth } from '@/lib/auth';

export function TagManagement() {
  const { isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [newTagName, setNewTagName] = useState('');
  const [deleteTagId, setDeleteTagId] = useState<string | null>(null);

  const { data: tags = [], isLoading } = useQuery({
    queryKey: ['admin-tags'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tags')
        .select('id, name, created_at')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  // Get song counts per tag
  const { data: tagCounts = {} } = useQuery({
    queryKey: ['admin-tag-counts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('song_tags')
        .select('tag_id');
      if (error) throw error;
      const counts: Record<string, number> = {};
      data.forEach((st) => {
        counts[st.tag_id] = (counts[st.tag_id] || 0) + 1;
      });
      return counts;
    },
  });

  const addTagMutation = useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.from('tags').insert({ name: name.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tags'] });
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      setNewTagName('');
      toast.success('Tag created');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create tag');
    },
  });

  const deleteTagMutation = useMutation({
    mutationFn: async (tagId: string) => {
      // Delete song_tags associations first
      await supabase.from('song_tags').delete().eq('tag_id', tagId);
      const { error } = await supabase.from('tags').delete().eq('id', tagId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tags'] });
      queryClient.invalidateQueries({ queryKey: ['admin-tag-counts'] });
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      toast.success('Tag deleted');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete tag');
    },
  });

  const handleAdd = () => {
    const name = newTagName.trim();
    if (!name) return;
    if (tags.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      toast.error('Tag already exists');
      return;
    }
    addTagMutation.mutate(name);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Tag className="h-5 w-5" />
          Categories / Tags
        </CardTitle>
        <CardDescription>Manage song categories used across the site</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add new tag */}
        <div className="flex gap-2">
          <Input
            placeholder="New category name..."
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          />
          <Button
            onClick={handleAdd}
            disabled={addTagMutation.isPending || !newTagName.trim()}
            size="sm"
            className="shrink-0"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add
          </Button>
        </div>

        {/* Tag list */}
        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading tags...</div>
        ) : tags.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No tags created yet</p>
        ) : (
          <div className="space-y-2">
            {tags.map((tag) => (
              <div
                key={tag.id}
                className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-card/50"
              >
                <div className="flex items-center gap-3">
                  <Badge variant="secondary">{tag.name}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {tagCounts[tag.id] || 0} {(tagCounts[tag.id] || 0) === 1 ? 'song' : 'songs'}
                  </span>
                </div>
                {isSuperAdmin && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => setDeleteTagId(tag.id)}
                    disabled={deleteTagMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <DeleteConfirmDialog
        open={!!deleteTagId}
        onOpenChange={(open) => { if (!open) setDeleteTagId(null); }}
        onConfirm={() => deleteTagId && deleteTagMutation.mutate(deleteTagId)}
        title="Delete this tag?"
        description={'This will remove the tag from all songs. Type "delete" to confirm.'}
      />
    </Card>
  );
}

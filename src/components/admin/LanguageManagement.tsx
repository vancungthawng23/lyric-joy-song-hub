import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Trash2, Globe } from 'lucide-react';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import { useAuth } from '@/lib/auth';

export function LanguageManagement() {
  const { isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [newName, setNewName] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: languages = [], isLoading } = useQuery({
    queryKey: ['admin-languages'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('languages')
        .select('id, name, created_at')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  const { data: langCounts = {} } = useQuery({
    queryKey: ['admin-language-counts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('song_languages')
        .select('language_id');
      if (error) throw error;
      const counts: Record<string, number> = {};
      data.forEach((sl) => {
        counts[sl.language_id] = (counts[sl.language_id] || 0) + 1;
      });
      return counts;
    },
  });

  const addMutation = useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.from('languages').insert({ name: name.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-languages'] });
      queryClient.invalidateQueries({ queryKey: ['languages'] });
      setNewName('');
      toast.success('Language created');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create language');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from('song_languages').delete().eq('language_id', id);
      const { error } = await supabase.from('languages').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-languages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-language-counts'] });
      queryClient.invalidateQueries({ queryKey: ['languages'] });
      toast.success('Language deleted');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete language');
    },
  });

  const handleAdd = () => {
    const name = newName.trim();
    if (!name) return;
    if (languages.some((l) => l.name.toLowerCase() === name.toLowerCase())) {
      toast.error('Language already exists');
      return;
    }
    addMutation.mutate(name);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5" />
          Languages
        </CardTitle>
        <CardDescription>Manage song languages used across the site</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex gap-2">
          <Input
            placeholder="New language name..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          />
          <Button
            onClick={handleAdd}
            disabled={addMutation.isPending || !newName.trim()}
            size="sm"
            className="shrink-0"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add
          </Button>
        </div>

        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading languages...</div>
        ) : languages.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No languages created yet</p>
        ) : (
          <div className="space-y-2">
            {languages.map((lang) => (
              <div
                key={lang.id}
                className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-card/50"
              >
                <div className="flex items-center gap-3">
                  <Badge variant="secondary">{lang.name}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {langCounts[lang.id] || 0} {(langCounts[lang.id] || 0) === 1 ? 'song' : 'songs'}
                  </span>
                </div>
                {isSuperAdmin && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => setDeleteId(lang.id)}
                    disabled={deleteMutation.isPending}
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
        open={!!deleteId}
        onOpenChange={(open) => { if (!open) setDeleteId(null); }}
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        title="Delete this language?"
        description={'This will remove the language from all songs. Type "delete" to confirm.'}
      />
    </Card>
  );
}

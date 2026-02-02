import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit, Save, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface LyricEditorProps {
  songId: string;
  currentLyrics: string | null;
  hasExistingLyrics: boolean;
}

export function LyricEditor({ songId, currentLyrics, hasExistingLyrics }: LyricEditorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [lyrics, setLyrics] = useState(currentLyrics || '');
  const queryClient = useQueryClient();

  const updateLyricsMutation = useMutation({
    mutationFn: async (newLyrics: string) => {
      if (hasExistingLyrics) {
        // Update existing lyrics
        const { error } = await supabase
          .from('lyrics')
          .update({ content: newLyrics })
          .eq('song_id', songId);

        if (error) throw error;
      } else {
        // Insert new lyrics
        const { error } = await supabase
          .from('lyrics')
          .insert({ song_id: songId, content: newLyrics });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['song', songId] });
      toast.success('Lyrics updated successfully');
      setIsOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update lyrics');
    },
  });

  const handleSave = () => {
    if (!lyrics.trim()) {
      toast.error('Lyrics cannot be empty');
      return;
    }
    updateLyricsMutation.mutate(lyrics);
  };

  const handleOpen = () => {
    setLyrics(currentLyrics || '');
    setIsOpen(true);
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={handleOpen}
        className="gap-2"
      >
        <Edit className="h-4 w-4" />
        {hasExistingLyrics ? 'Edit Lyrics' : 'Add Lyrics'}
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>
              {hasExistingLyrics ? 'Edit Lyrics' : 'Add Lyrics'}
            </DialogTitle>
            <DialogDescription>
              Update the lyrics for this song. Changes will be saved to the database.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Textarea
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder="Enter lyrics here..."
              className="min-h-[400px] font-mono text-sm"
            />

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setIsOpen(false)}
                disabled={updateLyricsMutation.isPending}
              >
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={updateLyricsMutation.isPending}
              >
                <Save className="mr-2 h-4 w-4" />
                {updateLyricsMutation.isPending ? 'Saving...' : 'Save Lyrics'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

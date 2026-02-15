import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit, Save, X, Youtube } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { TagSelector } from '@/components/song/TagSelector';
import { LanguageSelector } from '@/components/song/LanguageSelector';

interface LyricEditorProps {
  songId: string;
  currentLyrics: string | null;
  currentYoutubeUrl: string | null;
  hasExistingLyrics: boolean;
}

export function LyricEditor({ songId, currentLyrics, currentYoutubeUrl, hasExistingLyrics }: LyricEditorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [lyrics, setLyrics] = useState(currentLyrics || '');
  const [youtubeUrl, setYoutubeUrl] = useState(currentYoutubeUrl || '');
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: async ({ newLyrics, newYoutubeUrl }: { newLyrics: string; newYoutubeUrl: string }) => {
      // Update song's youtube_url
      const { error: songError } = await supabase
        .from('songs')
        .update({ youtube_url: newYoutubeUrl || null })
        .eq('id', songId);

      if (songError) throw songError;

      // Upsert lyrics (handles both insert and update)
      if (newLyrics.trim()) {
        const { error } = await supabase
          .from('lyrics')
          .upsert(
            { song_id: songId, content: newLyrics, updated_at: new Date().toISOString() },
            { onConflict: 'song_id' }
          );

        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['song', songId], refetchType: 'all' });
      toast.success('Song updated successfully');
      setIsOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update song');
    },
  });

  const handleSave = () => {
    if (!lyrics.trim() && hasExistingLyrics) {
      toast.error('Lyrics cannot be empty');
      return;
    }
    updateMutation.mutate({ newLyrics: lyrics, newYoutubeUrl: youtubeUrl });
  };

  const handleOpen = () => {
    setLyrics(currentLyrics || '');
    setYoutubeUrl(currentYoutubeUrl || '');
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
        {hasExistingLyrics ? 'Edit Song' : 'Add Content'}
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {hasExistingLyrics ? 'Edit Song Content' : 'Add Song Content'}
            </DialogTitle>
            <DialogDescription>
              Update the lyrics and YouTube link for this song.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="youtube-url" className="flex items-center gap-2">
                <Youtube className="h-4 w-4 text-red-500" />
                YouTube URL
              </Label>
              <Input
                id="youtube-url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">
                Paste a YouTube video URL to embed the music player
              </p>
            </div>

            <TagSelector songId={songId} />
            <LanguageSelector songId={songId} />

            <div className="space-y-2">
              <Label htmlFor="lyrics">Lyrics</Label>
              <Textarea
                id="lyrics"
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                placeholder="Enter lyrics here..."
                className="min-h-[300px] font-mono text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setIsOpen(false)}
                disabled={updateMutation.isPending}
              >
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={updateMutation.isPending}
              >
                <Save className="mr-2 h-4 w-4" />
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, X, Youtube, Mic } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { TagSelector } from '@/components/song/TagSelector';
import { LanguageSelector } from '@/components/song/LanguageSelector';
import { toast } from 'sonner';

interface EditSongDialogProps {
  songId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}

export function EditSongDialog({ songId, open, onOpenChange, onSaved }: EditSongDialogProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [album, setAlbum] = useState('');
  const [releaseYear, setReleaseYear] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [karaokeYoutubeUrl, setKaraokeYoutubeUrl] = useState('');
  const [lyrics, setLyrics] = useState('');

  // Fetch full song data
  const { data: song, isLoading } = useQuery({
    queryKey: ['edit-song', songId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('songs')
        .select(`
          id, title, album, release_year, youtube_url, karaoke_youtube_url,
          lyrics(content)
        `)
        .eq('id', songId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!songId && open,
  });

  // Populate form when song data loads
  useEffect(() => {
    if (song) {
      setTitle(song.title || '');
      setAlbum(song.album || '');
      setReleaseYear(song.release_year?.toString() || '');
      setYoutubeUrl(song.youtube_url || '');
      setKaraokeYoutubeUrl(song.karaoke_youtube_url || '');
      const lyricsContent = Array.isArray(song.lyrics)
        ? song.lyrics[0]?.content || ''
        : (song.lyrics as any)?.content || '';
      setLyrics(lyricsContent);
    }
  }, [song]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!songId) throw new Error('No song');

      // Update song record
      const { error: songError } = await supabase
        .from('songs')
        .update({
          title,
          album: album || null,
          release_year: releaseYear ? parseInt(releaseYear) : null,
          youtube_url: youtubeUrl || null,
          karaoke_youtube_url: karaokeYoutubeUrl || null,
        })
        .eq('id', songId);

      if (songError) throw songError;

      // Upsert lyrics
      if (lyrics.trim()) {
        const { error: lyricsError } = await supabase
          .from('lyrics')
          .upsert(
            { song_id: songId, content: lyrics, updated_at: new Date().toISOString() },
            { onConflict: 'song_id' }
          );
        if (lyricsError) throw lyricsError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artist-songs-admin'] });
      queryClient.invalidateQueries({ queryKey: ['edit-song', songId] });
      queryClient.invalidateQueries({ queryKey: ['song', songId] });
      toast.success('Song updated successfully');
      onOpenChange(false);
      onSaved?.();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update song');
    },
  });

  const handleSave = () => {
    if (!title.trim()) {
      toast.error('Song title is required');
      return;
    }
    saveMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Song</DialogTitle>
          <DialogDescription>
            Update song details, lyrics, and metadata.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 text-center text-muted-foreground">Loading song data...</div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Song Title *</Label>
              <Input
                id="edit-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter song title"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-album">Album</Label>
                <Input
                  id="edit-album"
                  value={album}
                  onChange={(e) => setAlbum(e.target.value)}
                  placeholder="Album name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-year">Release Year</Label>
                <Input
                  id="edit-year"
                  type="number"
                  value={releaseYear}
                  onChange={(e) => setReleaseYear(e.target.value)}
                  placeholder="e.g., 2024"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-youtube" className="flex items-center gap-2">
                <Youtube className="h-4 w-4 text-red-500" />
                YouTube URL
              </Label>
              <Input
                id="edit-youtube"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="font-mono text-sm"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-karaoke" className="flex items-center gap-2">
                <Mic className="h-4 w-4 text-purple-500" />
                Karaoke YouTube URL
              </Label>
              <Input
                id="edit-karaoke"
                value={karaokeYoutubeUrl}
                onChange={(e) => setKaraokeYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... (optional)"
                className="font-mono text-sm"
              />
            </div>

            {songId && (
              <>
                <TagSelector songId={songId} />
                <LanguageSelector songId={songId} />
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="edit-lyrics">Lyrics</Label>
              <Textarea
                id="edit-lyrics"
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                placeholder="Enter lyrics here..."
                className="min-h-[250px] font-mono text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saveMutation.isPending}>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saveMutation.isPending || !title.trim()}>
                <Save className="mr-2 h-4 w-4" />
                {saveMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

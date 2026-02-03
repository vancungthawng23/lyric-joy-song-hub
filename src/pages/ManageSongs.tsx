import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Music, Plus, X, Youtube, Disc, Calendar, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth';
import { Navigate, Link } from 'react-router-dom';

interface Artist {
  id: string;
  name: string;
  image_url: string | null;
}

interface Song {
  id: string;
  title: string;
  album: string | null;
  release_year: number | null;
  youtube_url: string | null;
}

export default function ManageSongs() {
  const { user, isAdmin, loading } = useAuth();
  const queryClient = useQueryClient();
  
  const [artistSearch, setArtistSearch] = useState('');
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [isAddSongOpen, setIsAddSongOpen] = useState(false);
  const [songToDelete, setSongToDelete] = useState<Song | null>(null);
  
  // New song form state
  const [newSong, setNewSong] = useState({
    title: '',
    album: '',
    release_year: '',
    youtube_url: '',
    lyrics: '',
  });

  // Search artists
  const { data: artists, isLoading: isSearching } = useQuery({
    queryKey: ['search-artists-admin', artistSearch],
    queryFn: async () => {
      if (!artistSearch.trim()) return [];
      
      const { data, error } = await supabase
        .from('artists')
        .select('id, name, image_url')
        .ilike('name', `%${artistSearch}%`)
        .order('name')
        .limit(10);
      
      if (error) throw error;
      return data as Artist[];
    },
    enabled: artistSearch.trim().length > 0,
  });

  // Fetch songs for selected artist
  const { data: artistSongs, isLoading: isLoadingSongs } = useQuery({
    queryKey: ['artist-songs-admin', selectedArtist?.id],
    queryFn: async () => {
      if (!selectedArtist) return [];
      
      const { data, error } = await supabase
        .from('songs')
        .select('id, title, album, release_year, youtube_url')
        .eq('artist_id', selectedArtist.id)
        .order('title');
      
      if (error) throw error;
      return data as Song[];
    },
    enabled: !!selectedArtist,
  });

  // Add song mutation
  const addSongMutation = useMutation({
    mutationFn: async () => {
      if (!selectedArtist) throw new Error('No artist selected');
      
      // Create song
      const { data: song, error: songError } = await supabase
        .from('songs')
        .insert({
          title: newSong.title,
          artist_id: selectedArtist.id,
          album: newSong.album || null,
          release_year: newSong.release_year ? parseInt(newSong.release_year) : null,
          youtube_url: newSong.youtube_url || null,
        })
        .select('id')
        .single();

      if (songError) throw songError;

      // Add lyrics if provided
      if (newSong.lyrics.trim()) {
        const { error: lyricsError } = await supabase
          .from('lyrics')
          .insert({ song_id: song.id, content: newSong.lyrics });

        if (lyricsError) throw lyricsError;
      }

      return song;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artist-songs-admin', selectedArtist?.id] });
      toast.success('Song added successfully!');
      setIsAddSongOpen(false);
      setNewSong({ title: '', album: '', release_year: '', youtube_url: '', lyrics: '' });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to add song');
    },
  });

  // Delete song mutation
  const deleteSongMutation = useMutation({
    mutationFn: async (songId: string) => {
      // First delete lyrics
      await supabase.from('lyrics').delete().eq('song_id', songId);
      
      // Then delete song
      const { error } = await supabase.from('songs').delete().eq('id', songId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artist-songs-admin', selectedArtist?.id] });
      toast.success('Song deleted successfully');
      setSongToDelete(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete song');
    },
  });

  const handleSelectArtist = (artist: Artist) => {
    setSelectedArtist(artist);
    setArtistSearch('');
  };

  const handleAddSong = () => {
    if (!newSong.title.trim()) {
      toast.error('Song title is required');
      return;
    }
    addSongMutation.mutate();
  };

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <Skeleton className="h-12 w-64 mb-8" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      </Layout>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center">
              <Music className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-display font-bold">Manage Songs</h1>
              <p className="text-muted-foreground">Add and manage songs for artists</p>
            </div>
          </div>
          <Button variant="outline" asChild>
            <Link to="/admin">Back to Dashboard</Link>
          </Button>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Artist Search */}
          <Card className="border-border/50 bg-card/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Search Artist
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Type artist name..."
                  value={artistSearch}
                  onChange={(e) => setArtistSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Search Results */}
              {isSearching && (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-14 w-full" />
                  ))}
                </div>
              )}

              {artists && artists.length > 0 && (
                <div className="space-y-2">
                  {artists.map((artist) => (
                    <button
                      key={artist.id}
                      onClick={() => handleSelectArtist(artist)}
                      className="w-full flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-left"
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/20 text-primary font-semibold">
                          {artist.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{artist.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {artistSearch && !isSearching && (!artists || artists.length === 0) && (
                <p className="text-center text-muted-foreground py-4">
                  No artists found for "{artistSearch}"
                </p>
              )}

              {/* Selected Artist */}
              {selectedArtist && (
                <div className="mt-6 p-4 rounded-lg bg-primary/10 border border-primary/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 ring-2 ring-primary/30">
                        <AvatarFallback className="bg-primary/20 text-primary font-semibold">
                          {selectedArtist.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{selectedArtist.name}</p>
                        <p className="text-sm text-muted-foreground">Selected Artist</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSelectedArtist(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Artist Songs */}
          <Card className="border-border/50 bg-card/50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Disc className="h-5 w-5" />
                  Songs
                </CardTitle>
                {selectedArtist && (
                  <Button size="sm" onClick={() => setIsAddSongOpen(true)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Song
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {!selectedArtist ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Music className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select an artist to view and manage their songs</p>
                </div>
              ) : isLoadingSongs ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : artistSongs && artistSongs.length > 0 ? (
                <div className="space-y-2">
                  {artistSongs.map((song) => (
                    <div
                      key={song.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <Link 
                          to={`/song/${song.id}`}
                          className="font-medium hover:text-primary transition-colors"
                        >
                          {song.title}
                        </Link>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          {song.album && (
                            <span className="flex items-center gap-1">
                              <Disc className="h-3 w-3" />
                              {song.album}
                            </span>
                          )}
                          {song.release_year && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {song.release_year}
                            </span>
                          )}
                          {song.youtube_url && (
                            <Youtube className="h-4 w-4 text-red-500" />
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setSongToDelete(song)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Music className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No songs yet for {selectedArtist.name}</p>
                  <Button
                    variant="outline"
                    className="mt-4 gap-2"
                    onClick={() => setIsAddSongOpen(true)}
                  >
                    <Plus className="h-4 w-4" />
                    Add First Song
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Add Song Dialog */}
        <Dialog open={isAddSongOpen} onOpenChange={setIsAddSongOpen}>
          <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Song</DialogTitle>
              <DialogDescription>
                Add a new song for {selectedArtist?.name}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Song Title *</Label>
                <Input
                  id="title"
                  placeholder="Enter song title"
                  value={newSong.title}
                  onChange={(e) => setNewSong({ ...newSong, title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="album">Album</Label>
                  <Input
                    id="album"
                    placeholder="Album name"
                    value={newSong.album}
                    onChange={(e) => setNewSong({ ...newSong, album: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="year">Release Year</Label>
                  <Input
                    id="year"
                    type="number"
                    placeholder="e.g., 2024"
                    value={newSong.release_year}
                    onChange={(e) => setNewSong({ ...newSong, release_year: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="youtube" className="flex items-center gap-2">
                  <Youtube className="h-4 w-4 text-red-500" />
                  YouTube URL
                </Label>
                <Input
                  id="youtube"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={newSong.youtube_url}
                  onChange={(e) => setNewSong({ ...newSong, youtube_url: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lyrics">Lyrics</Label>
                <Textarea
                  id="lyrics"
                  placeholder="Enter lyrics (optional - can add later)"
                  value={newSong.lyrics}
                  onChange={(e) => setNewSong({ ...newSong, lyrics: e.target.value })}
                  className="min-h-[200px]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsAddSongOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleAddSong}
                  disabled={addSongMutation.isPending || !newSong.title.trim()}
                >
                  {addSongMutation.isPending ? 'Adding...' : 'Add Song'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={!!songToDelete} onOpenChange={() => setSongToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Song</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{songToDelete?.title}"? This will also delete the lyrics. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => songToDelete && deleteSongMutation.mutate(songToDelete.id)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleteSongMutation.isPending ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Layout>
  );
}

import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Music, Plus, X, Youtube, Disc, Calendar, Trash2, UserPlus, Camera, Loader2, Edit, ExternalLink } from 'lucide-react';
import { ImageCropDialog } from '@/components/shared/ImageCropDialog';
import { songUrl } from '@/lib/urlHelpers';
import { supabase } from '@/integrations/supabase/client';
import { useTags } from '@/hooks/useTags';
import { useLanguages } from '@/hooks/useLanguages';
import { Layout } from '@/components/layout/Layout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth';
import { Navigate, Link } from 'react-router-dom';
import { AllArtistsList } from '@/components/admin/AllArtistsList';
import { EditSongDialog } from '@/components/admin/EditSongDialog';

interface Artist {
  id: string;
  name: string;
  image_url: string | null;
  bio?: string | null;
}

interface Song {
  id: string;
  title: string;
  album: string | null;
  release_year: number | null;
  youtube_url: string | null;
}

export default function ManageSongs() {
  const { user, isAdmin, isSuperAdmin, loading } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [artistSearch, setArtistSearch] = useState('');
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [isAddSongOpen, setIsAddSongOpen] = useState(false);
  const [isAddArtistOpen, setIsAddArtistOpen] = useState(false);
  const [isEditArtistOpen, setIsEditArtistOpen] = useState(false);
  const [songToDelete, setSongToDelete] = useState<Song | null>(null);
  const [editingSongId, setEditingSongId] = useState<string | null>(null);
  const [artistToDelete, setArtistToDelete] = useState<Artist | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [isCropDialogOpen, setIsCropDialogOpen] = useState(false);
  const [cropTarget, setCropTarget] = useState<'existing' | 'new'>('existing');
  const newArtistFileInputRef = useRef<HTMLInputElement>(null);
  
  // New song form state
  const [newSong, setNewSong] = useState({
    title: '',
    album: '',
    release_year: '',
    youtube_url: '',
    karaoke_youtube_url: '',
    lyrics: '',
  });
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [selectedLanguageIds, setSelectedLanguageIds] = useState<string[]>([]);
  const { data: allTags = [] } = useTags();
  const { data: allLanguages = [] } = useLanguages();

  // New artist form state
  const [newArtist, setNewArtist] = useState({
    name: '',
    bio: '',
    image: null as File | null,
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
          karaoke_youtube_url: newSong.karaoke_youtube_url || null,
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

      // Assign tags
      if (selectedTagIds.length > 0) {
        const { error: tagError } = await supabase
          .from('song_tags')
          .insert(selectedTagIds.map(tagId => ({ song_id: song.id, tag_id: tagId })));
        if (tagError) throw tagError;
      }

      // Assign languages
      if (selectedLanguageIds.length > 0) {
        const { error: langError } = await supabase
          .from('song_languages')
          .insert(selectedLanguageIds.map(langId => ({ song_id: song.id, language_id: langId })));
        if (langError) throw langError;
      }

      return song;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artist-songs-admin', selectedArtist?.id] });
      toast.success('Song added successfully!');
      setIsAddSongOpen(false);
      setNewSong({ title: '', album: '', release_year: '', youtube_url: '', karaoke_youtube_url: '', lyrics: '' });
      setSelectedTagIds([]);
      setSelectedLanguageIds([]);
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

  // Add artist mutation
  const addArtistMutation = useMutation({
    mutationFn: async () => {
      let imageUrl: string | null = null;

      // Upload image if provided
      if (newArtist.image) {
        const fileExt = newArtist.image.name.split('.').pop();
        const fileName = `${crypto.randomUUID()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('artist-images')
          .upload(fileName, newArtist.image);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('artist-images')
          .getPublicUrl(fileName);
        
        imageUrl = publicUrl;
      }

      const { data, error } = await supabase
        .from('artists')
        .insert({
          name: newArtist.name,
          bio: newArtist.bio || null,
          image_url: imageUrl,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['search-artists-admin'] });
      toast.success('Artist added successfully!');
      setIsAddArtistOpen(false);
      setNewArtist({ name: '', bio: '', image: null });
      setSelectedArtist(data);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to add artist');
    },
  });

  // Update artist image mutation
  const updateArtistImageMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!selectedArtist) throw new Error('No artist selected');

      const fileExt = file.name.split('.').pop();
      const fileName = `${selectedArtist.id}.${fileExt}`;

      // Delete old image if exists
      if (selectedArtist.image_url) {
        const oldPath = selectedArtist.image_url.split('/').pop();
        if (oldPath) {
          await supabase.storage.from('artist-images').remove([oldPath]);
        }
      }

      const { error: uploadError } = await supabase.storage
        .from('artist-images')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('artist-images')
        .getPublicUrl(fileName);

      // Update artist record
      const { error: updateError } = await supabase
        .from('artists')
        .update({ image_url: `${publicUrl}?t=${Date.now()}` })
        .eq('id', selectedArtist.id);

      if (updateError) throw updateError;

      return publicUrl;
    },
    onSuccess: (publicUrl) => {
      setSelectedArtist(prev => prev ? { ...prev, image_url: `${publicUrl}?t=${Date.now()}` } : null);
      queryClient.invalidateQueries({ queryKey: ['search-artists-admin'] });
      queryClient.invalidateQueries({ queryKey: ['artist', selectedArtist?.id] });
      toast.success('Artist photo updated!');
      setIsUploadingImage(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update photo');
      setIsUploadingImage(false);
    },
  });

  // Delete artist mutation (cascade delete lyrics, songs, then artist)
  const deleteArtistMutation = useMutation({
    mutationFn: async (artistId: string) => {
      // First get all song IDs for this artist
      const { data: songs, error: fetchError } = await supabase
        .from('songs')
        .select('id')
        .eq('artist_id', artistId);

      if (fetchError) throw fetchError;

      if (songs && songs.length > 0) {
        const songIds = songs.map((s) => s.id);

        // Delete all lyrics for these songs
        const { error: lyricsError } = await supabase
          .from('lyrics')
          .delete()
          .in('song_id', songIds);

        if (lyricsError) throw lyricsError;

        // Delete all songs
        const { error: songsError } = await supabase
          .from('songs')
          .delete()
          .eq('artist_id', artistId);

        if (songsError) throw songsError;
      }

      // Finally delete the artist
      const { error: artistError } = await supabase
        .from('artists')
        .delete()
        .eq('id', artistId);

      if (artistError) throw artistError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['search-artists-admin'] });
      queryClient.invalidateQueries({ queryKey: ['all-artists'] });
      toast.success('Artist and all their songs deleted successfully');
      setArtistToDelete(null);
      if (selectedArtist?.id === artistToDelete?.id) {
        setSelectedArtist(null);
      }
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete artist');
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

  const handleAddArtist = () => {
    if (!newArtist.name.trim()) {
      toast.error('Artist name is required');
      return;
    }
    addArtistMutation.mutate();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'existing' | 'new' = 'existing') => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check for browser-compatible image formats
    const supportedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
    if (!supportedTypes.includes(file.type)) {
      if (file.name.toLowerCase().endsWith('.heic') || file.name.toLowerCase().endsWith('.heif')) {
        toast.error('HEIC/HEIF files are not supported by browsers. Please convert to JPG or PNG first.');
      } else {
        toast.error('Please use JPG, PNG, GIF, or WebP format');
      }
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    // Open crop dialog
    const reader = new FileReader();
    reader.onload = () => {
      setCropImageSrc(reader.result as string);
      setCropTarget(target);
      setIsCropDialogOpen(true);
    };
    reader.readAsDataURL(file);
    // Reset input so same file can be re-selected
    e.target.value = '';
  };

  const handleCropComplete = (croppedBlob: Blob) => {
    setIsCropDialogOpen(false);
    setCropImageSrc(null);

    if (cropTarget === 'existing') {
      setIsUploadingImage(true);
      const file = new File([croppedBlob], 'cropped.jpg', { type: 'image/jpeg' });
      updateArtistImageMutation.mutate(file);
    } else {
      const file = new File([croppedBlob], 'cropped.jpg', { type: 'image/jpeg' });
      setNewArtist(prev => ({ ...prev, image: file }));
    }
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
      <div className="container mx-auto px-4 py-8 sm:py-12 overflow-x-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 sm:mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
              <Music className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-display font-bold truncate">Manage Songs</h1>
              <p className="text-sm sm:text-base text-muted-foreground">Add and manage songs for artists</p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button onClick={() => setIsAddArtistOpen(true)} size="sm" className="gap-2">
              <UserPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Artist</span>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/admin" className="gap-2">
                <span className="hidden sm:inline">Dashboard</span>
                <span className="sm:hidden">Back</span>
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 sm:gap-8">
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
                      <div className="relative group">
                        <Avatar className="h-16 w-16 ring-2 ring-primary/30">
                          <AvatarImage src={selectedArtist.image_url || undefined} alt={selectedArtist.name} />
                          <AvatarFallback className="bg-primary/20 text-primary font-semibold text-lg">
                            {selectedArtist.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploadingImage}
                          className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          {isUploadingImage ? (
                            <Loader2 className="h-5 w-5 text-white animate-spin" />
                          ) : (
                            <Camera className="h-5 w-5 text-white" />
                          )}
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </div>
                      <div>
                        <p className="font-semibold">{selectedArtist.name}</p>
                        <p className="text-sm text-muted-foreground">Hover photo to change</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {isSuperAdmin && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setArtistToDelete(selectedArtist)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSelectedArtist(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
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
                          <span className="font-medium">
                            {song.title}
                          </span>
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
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-primary"
                            onClick={() => setEditingSongId(song.id)}
                            title="Edit song"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Link
                            to={songUrl(song.id, selectedArtist?.name || 'unknown', song.title)}
                            className="inline-flex items-center justify-center h-9 w-9 rounded-md text-muted-foreground hover:text-primary hover:bg-accent transition-colors"
                            title="View song page"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                          {isSuperAdmin && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => setSongToDelete(song)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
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

        {/* All Artists Section */}
        <AllArtistsList onSelectArtist={handleSelectArtist} />

        {/* Edit Song Dialog */}
        <EditSongDialog
          songId={editingSongId}
          open={!!editingSongId}
          onOpenChange={(open) => { if (!open) setEditingSongId(null); }}
          onSaved={() => queryClient.invalidateQueries({ queryKey: ['artist-songs-admin', selectedArtist?.id] })}
        />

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
                <Label htmlFor="karaoke-youtube" className="flex items-center gap-2">
                  <Youtube className="h-4 w-4 text-purple-500" />
                  Karaoke YouTube URL
                </Label>
                <Input
                  id="karaoke-youtube"
                  placeholder="https://www.youtube.com/watch?v=... (optional)"
                  value={newSong.karaoke_youtube_url}
                  onChange={(e) => setNewSong({ ...newSong, karaoke_youtube_url: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  Optional: Add a karaoke/instrumental version
                </p>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <Label>Tags</Label>
                <div className="flex flex-wrap gap-1.5">
                  {allTags.map(tag => {
                    const isSelected = selectedTagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => setSelectedTagIds(prev =>
                          isSelected ? prev.filter(id => id !== tag.id) : [...prev, tag.id]
                        )}
                        className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                          isSelected
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-secondary/50 text-secondary-foreground border-border hover:bg-secondary'
                        }`}
                      >
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Languages */}
              <div className="space-y-2">
                <Label>Languages</Label>
                <div className="flex flex-wrap gap-1.5">
                  {allLanguages.map(lang => {
                    const isSelected = selectedLanguageIds.includes(lang.id);
                    return (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => setSelectedLanguageIds(prev =>
                          isSelected ? prev.filter(id => id !== lang.id) : [...prev, lang.id]
                        )}
                        className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                          isSelected
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-secondary/50 text-secondary-foreground border-border hover:bg-secondary'
                        }`}
                      >
                        {lang.name}
                      </button>
                    );
                  })}
                </div>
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

        <DeleteConfirmDialog
          open={!!songToDelete}
          onOpenChange={(open) => { if (!open) setSongToDelete(null); }}
          onConfirm={() => songToDelete && deleteSongMutation.mutate(songToDelete.id)}
          title={`Delete "${songToDelete?.title}"?`}
          description={'This will also delete the lyrics. This action cannot be undone. Type "delete" to confirm.'}
        />

        {/* Add Artist Dialog */}
        <Dialog open={isAddArtistOpen} onOpenChange={setIsAddArtistOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                Add New Artist
              </DialogTitle>
              <DialogDescription>
                Create a new artist to add songs to
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="artist-name">Artist Name *</Label>
                <Input
                  id="artist-name"
                  placeholder="Enter artist name"
                  value={newArtist.name}
                  onChange={(e) => setNewArtist({ ...newArtist, name: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="artist-bio">Bio</Label>
                <Textarea
                  id="artist-bio"
                  placeholder="Enter artist bio (optional)"
                  value={newArtist.bio}
                  onChange={(e) => setNewArtist({ ...newArtist, bio: e.target.value })}
                  className="min-h-[100px]"
                />
              </div>

              <div className="space-y-2">
                <Label>Artist Photo</Label>
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    {newArtist.image ? (
                      <AvatarImage src={URL.createObjectURL(newArtist.image)} alt="Preview" />
                    ) : (
                      <AvatarFallback className="bg-primary/20 text-primary">
                        {newArtist.name ? newArtist.name.slice(0, 2).toUpperCase() : '??'}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div className="flex-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => newArtistFileInputRef.current?.click()}
                      className="gap-2"
                    >
                      <Camera className="h-4 w-4" />
                      {newArtist.image ? 'Change Photo' : 'Choose Photo'}
                    </Button>
                    <input
                      ref={newArtistFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                      onChange={(e) => handleImageUpload(e, 'new')}
                      className="hidden"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Max 5MB • JPG, PNG, GIF, WebP</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => {
                  setIsAddArtistOpen(false);
                  setNewArtist({ name: '', bio: '', image: null });
                }}>
                  Cancel
                </Button>
                <Button
                  onClick={handleAddArtist}
                  disabled={addArtistMutation.isPending || !newArtist.name.trim()}
                >
                  {addArtistMutation.isPending ? 'Adding...' : 'Add Artist'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <DeleteConfirmDialog
          open={!!artistToDelete}
          onOpenChange={(open) => { if (!open) setArtistToDelete(null); }}
          onConfirm={() => artistToDelete && deleteArtistMutation.mutate(artistToDelete.id)}
          title={`Delete "${artistToDelete?.name}"?`}
          description={'This will permanently delete all their songs and lyrics. Type "delete" to confirm.'}
        />

        {/* Image Crop Dialog */}
        {cropImageSrc && (
          <ImageCropDialog
            open={isCropDialogOpen}
            imageSrc={cropImageSrc}
            onClose={() => {
              setIsCropDialogOpen(false);
              setCropImageSrc(null);
            }}
            onCropComplete={handleCropComplete}
            aspectRatio={1}
            cropShape="round"
            title="Adjust Artist Photo"
          />
        )}
      </div>
    </Layout>
  );
}

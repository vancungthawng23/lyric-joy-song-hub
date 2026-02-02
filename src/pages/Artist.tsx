import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Music } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { SongCard } from '@/components/cards/SongCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function Artist() {
  const { id } = useParams<{ id: string }>();

  const { data: artist, isLoading: loadingArtist } = useQuery({
    queryKey: ['artist', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('artists')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: songs, isLoading: loadingSongs } = useQuery({
    queryKey: ['artist-songs', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('songs')
        .select(`
          id,
          title,
          cover_image_url,
          album,
          artists (
            id,
            name
          )
        `)
        .eq('artist_id', id)
        .order('title');
      
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  if (loadingArtist) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <Skeleton className="h-8 w-32 mb-8" />
          <div className="flex flex-col md:flex-row items-center gap-8 mb-12">
            <Skeleton className="w-48 h-48 rounded-full" />
            <div className="space-y-4 text-center md:text-left">
              <Skeleton className="h-12 w-64" />
              <Skeleton className="h-20 w-96" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!artist) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">Artist not found</h1>
          <Button asChild>
            <Link to="/search">Back to Search</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        {/* Back button */}
        <Button variant="ghost" asChild className="mb-8">
          <Link to="/search">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Search
          </Link>
        </Button>

        {/* Artist Header */}
        <div className="flex flex-col md:flex-row items-center gap-8 mb-12">
          <div className="w-48 h-48 rounded-full overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20 flex-shrink-0">
            {artist.image_url ? (
              <img
                src={artist.image_url}
                alt={artist.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-6xl font-display font-bold text-primary/50">
                  {artist.name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>

          <div className="text-center md:text-left">
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              {artist.name}
            </h1>
            {artist.bio && (
              <p className="text-lg text-muted-foreground max-w-2xl">
                {artist.bio}
              </p>
            )}
            <p className="text-sm text-muted-foreground mt-4">
              {songs?.length || 0} {songs?.length === 1 ? 'song' : 'songs'}
            </p>
          </div>
        </div>

        {/* Songs */}
        <div>
          <h2 className="text-2xl font-display font-bold mb-6">Songs</h2>
          
          {loadingSongs ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-square rounded-lg" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : songs && songs.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {songs.map((song) => (
                <SongCard
                  key={song.id}
                  id={song.id}
                  title={song.title}
                  artistName={song.artists?.name || artist.name}
                  artistId={artist.id}
                  coverImageUrl={song.cover_image_url}
                  album={song.album}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <Music className="w-8 h-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground">No songs available yet</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

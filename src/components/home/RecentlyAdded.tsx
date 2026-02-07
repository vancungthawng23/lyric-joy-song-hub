import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { SongCard } from '@/components/cards/SongCard';
import { ArtistCard } from '@/components/cards/ArtistCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Clock } from 'lucide-react';

export function RecentlyAdded() {
  const { data: recentSongs, isLoading: loadingSongs } = useQuery({
    queryKey: ['recently-added-songs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('songs')
        .select(`
          id, title, cover_image_url, album, created_at,
          artists (id, name)
        `)
        .order('created_at', { ascending: false })
        .limit(6);
      if (error) throw error;
      return data;
    },
  });

  const { data: recentArtists, isLoading: loadingArtists } = useQuery({
    queryKey: ['recently-added-artists'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('artists')
        .select('id, name, image_url, created_at')
        .order('created_at', { ascending: false })
        .limit(6);
      if (error) throw error;
      return data;
    },
  });

  const isLoading = loadingSongs || loadingArtists;
  const hasSongs = recentSongs && recentSongs.length > 0;
  const hasArtists = recentArtists && recentArtists.length > 0;

  if (!isLoading && !hasSongs && !hasArtists) return null;

  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
            <Clock className="w-5 h-5 text-primary" />
          </div>
          <h2 className="text-3xl font-display font-bold">Recently Added</h2>
        </div>

        {/* Recent Songs */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 mb-12">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : hasSongs ? (
          <>
            <h3 className="text-lg font-semibold text-muted-foreground mb-4">Songs</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 mb-12">
              {recentSongs.map((song) => (
                <SongCard
                  key={song.id}
                  id={song.id}
                  title={song.title}
                  artistName={song.artists?.name || 'Unknown'}
                  artistId={song.artists?.id || ''}
                  coverImageUrl={song.cover_image_url}
                  album={song.album}
                />
              ))}
            </div>
          </>
        ) : null}

        {/* Recent Artists */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square rounded-full" />
                <Skeleton className="h-4 w-3/4 mx-auto" />
              </div>
            ))}
          </div>
        ) : hasArtists ? (
          <>
            <h3 className="text-lg font-semibold text-muted-foreground mb-4">Artists</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {recentArtists.map((artist) => (
                <ArtistCard
                  key={artist.id}
                  id={artist.id}
                  name={artist.name}
                  imageUrl={artist.image_url}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}

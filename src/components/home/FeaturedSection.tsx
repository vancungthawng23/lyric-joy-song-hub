import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { SongCard } from '@/components/cards/SongCard';
import { ArtistCard } from '@/components/cards/ArtistCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, TrendingUp, Clock } from 'lucide-react';

interface Song {
  id: string;
  title: string;
  cover_image_url: string | null;
  album: string | null;
  artists: {
    id: string;
    name: string;
  };
}

interface Artist {
  id: string;
  name: string;
  image_url: string | null;
}

export function FeaturedSection() {
  const { data: featuredSongs, isLoading: loadingFeatured } = useQuery({
    queryKey: ['featured-songs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('songs')
        .select(`
          id,
          title,
          cover_image_url,
          album,
          artists!inner (
            id,
            name
          )
        `)
        .eq('is_featured', true)
        .limit(6);
      
      if (error) throw error;
      return data as Song[];
    },
  });

  const { data: featuredArtists, isLoading: loadingArtists } = useQuery({
    queryKey: ['featured-artists'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('artists')
        .select('id, name, image_url')
        .limit(6);
      
      if (error) throw error;
      return data as Artist[];
    },
  });

  const { data: recentSongs, isLoading: loadingRecent } = useQuery({
    queryKey: ['recent-songs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('songs')
        .select(`
          id,
          title,
          cover_image_url,
          album,
          artists!inner (
            id,
            name
          )
        `)
        .order('created_at', { ascending: false })
        .limit(6);
      
      if (error) throw error;
      return data as Song[];
    },
  });

  return (
    <section className="py-16">
      <div className="container mx-auto px-4 space-y-16">
        {/* Featured Songs */}
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
              <Star className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-3xl font-display font-bold">Featured Songs</h2>
          </div>
          
          {loadingFeatured ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-square rounded-lg" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : featuredSongs && featuredSongs.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {featuredSongs.map((song) => (
                <SongCard
                  key={song.id}
                  id={song.id}
                  title={song.title}
                  artistName={song.artists.name}
                  artistId={song.artists.id}
                  coverImageUrl={song.cover_image_url}
                  album={song.album}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No featured songs yet. Check back soon!</p>
            </div>
          )}
        </div>

        {/* Featured Artists */}
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-accent" />
            </div>
            <h2 className="text-3xl font-display font-bold">Popular Artists</h2>
          </div>
          
          {loadingArtists ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-square rounded-full" />
                  <Skeleton className="h-4 w-3/4 mx-auto" />
                </div>
              ))}
            </div>
          ) : featuredArtists && featuredArtists.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {featuredArtists.map((artist) => (
                <ArtistCard
                  key={artist.id}
                  id={artist.id}
                  name={artist.name}
                  imageUrl={artist.image_url}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No artists yet. Check back soon!</p>
            </div>
          )}
        </div>

        {/* Recently Added */}
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
              <Clock className="w-5 h-5 text-success" />
            </div>
            <h2 className="text-3xl font-display font-bold">Recently Added</h2>
          </div>
          
          {loadingRecent ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-square rounded-lg" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : recentSongs && recentSongs.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {recentSongs.map((song) => (
                <SongCard
                  key={song.id}
                  id={song.id}
                  title={song.title}
                  artistName={song.artists.name}
                  artistId={song.artists.id}
                  coverImageUrl={song.cover_image_url}
                  album={song.album}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No songs added yet. Check back soon!</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

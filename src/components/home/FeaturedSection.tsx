import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ArtistCard } from '@/components/cards/ArtistCard';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp } from 'lucide-react';

interface Artist {
  id: string;
  name: string;
  image_url: string | null;
  total_views: number;
}

export function FeaturedSection() {
  const { data: featuredArtists, isLoading: loadingArtists } = useQuery({
    queryKey: ['popular-artists-by-views'],
    queryFn: async () => {
      // Fetch all artists with their songs' view counts
      const { data, error } = await supabase
        .from('artists')
        .select(`
          id, 
          name, 
          image_url,
          songs (view_count)
        `);
      
      if (error) throw error;
      
      // Calculate total view count per artist and sort
      const artistsWithViews = (data || []).map(artist => ({
        id: artist.id,
        name: artist.name,
        image_url: artist.image_url,
        total_views: (artist.songs || []).reduce((sum: number, song: { view_count: number }) => sum + (song.view_count || 0), 0),
      }));
      
      // Sort by total views descending and take top 6
      return artistsWithViews
        .sort((a, b) => b.total_views - a.total_views)
        .slice(0, 6) as Artist[];
    },
  });

  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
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
      </div>
    </section>
  );
}

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { SongCard } from '@/components/cards/SongCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Clock } from 'lucide-react';

export function RecentlyAdded() {
  const { data: recentSongs, isLoading } = useQuery({
    queryKey: ['recently-added-songs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('songs')
        .select(`
          id,
          title,
          cover_image_url,
          album,
          created_at,
          artists (
            id,
            name
          )
        `)
        .order('created_at', { ascending: false })
        .limit(6);

      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-3 mb-8">
            <Skeleton className="w-10 h-10 rounded-lg" />
            <Skeleton className="h-8 w-48" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!recentSongs || recentSongs.length === 0) return null;

  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
            <Clock className="w-5 h-5 text-primary" />
          </div>
          <h2 className="text-3xl font-display font-bold">Recently Added</h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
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
      </div>
    </section>
  );
}

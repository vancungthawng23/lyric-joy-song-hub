import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { songUrl } from '@/lib/urlHelpers';
import { Compass, TrendingUp, Shuffle, Tag, Eye, Music, Play } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useTags } from '@/hooks/useTags';
import { useState, useMemo } from 'react';

interface SongWithArtist {
  id: string;
  title: string;
  cover_image_url: string | null;
  album: string | null;
  view_count: number;
  artists: {
    id: string;
    name: string;
    image_url: string | null;
  };
}

export default function Discover() {
  const { data: tags = [] } = useTags();
  const [refreshKey, setRefreshKey] = useState(0);

  // Trending songs (top 10 by view count)
  const { data: trending, isLoading: trendingLoading } = useQuery({
    queryKey: ['trending-songs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('songs')
        .select('id, title, cover_image_url, album, view_count, artists(id, name, image_url)')
        .order('view_count', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data as SongWithArtist[];
    },
  });

  // All songs for random picks
  const { data: allSongs, isLoading: allLoading } = useQuery({
    queryKey: ['all-songs-discover'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('songs')
        .select('id, title, cover_image_url, album, view_count, artists(id, name, image_url)');
      if (error) throw error;
      return data as SongWithArtist[];
    },
  });

  // Random picks - shuffle on mount and when user clicks refresh
  const randomPicks = useMemo(() => {
    if (!allSongs || allSongs.length === 0) return [];
    const shuffled = [...allSongs].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 6);
  }, [allSongs, refreshKey]);

  // Tag counts
  const { data: tagCounts = {} } = useQuery({
    queryKey: ['tag-song-counts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('song_tags')
        .select('tag_id');
      if (error) throw error;
      const counts: Record<string, number> = {};
      data.forEach(st => {
        counts[st.tag_id] = (counts[st.tag_id] || 0) + 1;
      });
      return counts;
    },
  });

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
            <Compass className="w-4 h-4" />
            Discover
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
            Explore <span className="gradient-text">Music</span>
          </h1>
          <p className="text-lg text-muted-foreground">
            Find trending songs, browse by category, or let us surprise you
          </p>
        </div>

        {/* Browse by Tags */}
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-6">
            <Tag className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-display font-semibold">Browse by Category</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {tags.map(tag => (
              <Link
                key={tag.id}
                to={`/search?tag=${tag.id}`}
                className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/50 hover:bg-card hover:border-primary/30 transition-all duration-300 p-4 text-center"
              >
                <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                  {tag.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {tagCounts[tag.id] || 0} {(tagCounts[tag.id] || 0) === 1 ? 'song' : 'songs'}
                </p>
              </Link>
            ))}
            {tags.length === 0 && (
              <p className="text-muted-foreground col-span-full text-center py-4">No categories yet</p>
            )}
          </div>
        </section>

        {/* Trending Songs */}
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-display font-semibold">Trending</h2>
          </div>
          {trendingLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-3 rounded-xl">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-2/5" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : trending && trending.length > 0 ? (
            <div className="space-y-1">
              {trending.map((song, index) => (
                <Link
                  key={song.id}
                  to={songUrl(song.id, song.artists?.name || 'unknown', song.title)}
                  className="group flex items-center gap-4 p-3 rounded-xl hover:bg-card border border-transparent hover:border-border/50 transition-all"
                >
                  <span className="text-lg font-bold text-muted-foreground w-8 text-center tabular-nums">
                    {index + 1}
                  </span>
                  <Avatar className="h-10 w-10 ring-2 ring-background shadow-sm">
                    <AvatarImage src={song.artists.image_url || undefined} alt={song.artists.name} className="object-cover" />
                    <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary font-semibold text-xs">
                      {song.artists.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                      {song.title}
                    </h3>
                    <p className="text-sm text-muted-foreground truncate">
                      {song.artists.name}
                      {song.album && <span className="text-muted-foreground/60"> • {song.album}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Eye className="h-3.5 w-3.5" />
                    <span className="tabular-nums">{song.view_count.toLocaleString()}</span>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="h-4 w-4 text-primary ml-0.5" fill="currentColor" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">No songs yet</p>
          )}
        </section>

        {/* Random Picks */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Shuffle className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-display font-semibold">Surprise Me</h2>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRefreshKey(k => k + 1)}
              className="gap-2"
              disabled={allLoading}
            >
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle
            </Button>
          </div>
          {allLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="aspect-square rounded-lg" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : randomPicks.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {randomPicks.map(song => (
                <Link
                  key={song.id}
                  to={songUrl(song.id, song.artists?.name || 'unknown', song.title)}
                  className="group block"
                >
                  <div className="relative aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-secondary to-muted mb-2">
                    {song.cover_image_url ? (
                      <img
                        src={song.cover_image_url}
                        alt={song.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Music className="w-10 h-10 text-muted-foreground/30" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                      <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-lg">
                        <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
                      </div>
                    </div>
                  </div>
                  <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1 text-sm">
                    {song.title}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {song.artists.name}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">No songs available</p>
          )}
        </section>
      </div>
    </Layout>
  );
}

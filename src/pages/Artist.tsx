import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Music, Play, Youtube } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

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
          youtube_url,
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

  const isLoading = loadingArtist;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 min-h-[calc(100vh-4rem)]">
        {isLoading ? (
          <>
            {/* Back button skeleton - matches actual button */}
            <Skeleton className="h-10 w-36 mb-8 rounded-md" />
            
            {/* Artist header skeleton - matches actual layout */}
            <div className="flex items-center gap-4 mb-8 pb-8 border-b border-border/50">
              <Skeleton className="h-16 w-16 rounded-full flex-shrink-0" />
              <div className="space-y-2">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>

            {/* Songs section skeleton */}
            <div>
              <Skeleton className="h-7 w-16 mb-4" />
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-card/50">
                    <Skeleton className="h-12 w-12 rounded-lg flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-1/3" />
                      <Skeleton className="h-4 w-1/4" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-8 w-8 rounded-full" />
                      <Skeleton className="h-10 w-10 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : !artist ? (
          <div className="py-20 text-center">
            <h1 className="text-2xl font-bold mb-4">Artist not found</h1>
            <Button asChild>
              <Link to="/search">Back to Search</Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Back button */}
            <Button variant="ghost" asChild className="mb-8">
              <Link to="/search">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Search
              </Link>
            </Button>

            {/* Artist Header - Compact with Avatar */}
            <div className="flex items-center gap-4 mb-8 pb-8 border-b border-border/50">
              <Avatar className="h-16 w-16 ring-2 ring-background shadow-lg flex-shrink-0">
                <AvatarImage 
                  src={artist.image_url || undefined} 
                  alt={artist.name}
                  className="object-cover"
                />
                <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary font-bold text-xl">
                  {artist.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <div>
                <h1 className="text-2xl md:text-3xl font-display font-bold">
                  {artist.name}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {songs?.length || 0} {songs?.length === 1 ? 'song' : 'songs'}
                </p>
              </div>
            </div>

            {/* Bio if exists */}
            {artist.bio && (
              <p className="text-muted-foreground mb-8 max-w-2xl">
                {artist.bio}
              </p>
            )}

            {/* Songs List */}
            <div>
              <h2 className="text-xl font-display font-semibold mb-4">Songs</h2>
              
              {loadingSongs ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-card/50">
                      <Skeleton className="h-12 w-12 rounded-lg flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-3 w-1/4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : songs && songs.length > 0 ? (
                <div className="space-y-2">
                  {songs.map((song) => (
                    <Link
                      key={song.id}
                      to={`/song/${song.id}`}
                      className="group flex items-center gap-4 p-4 rounded-xl bg-card/50 hover:bg-card border border-transparent hover:border-border/50 transition-all duration-200"
                    >
                      {/* Song Cover */}
                      {song.cover_image_url && (
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-gradient-to-br from-primary/10 to-accent/10 flex-shrink-0">
                          <img
                            src={song.cover_image_url}
                            alt={song.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      {/* Song Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                          {song.title}
                        </h3>
                        {song.album && (
                          <p className="text-sm text-muted-foreground truncate">
                            {song.album}
                          </p>
                        )}
                      </div>

                      {/* Indicators */}
                      <div className="flex items-center gap-2">
                        {song.youtube_url && (
                          <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center" title="Has video">
                            <Youtube className="h-4 w-4 text-red-500" />
                          </div>
                        )}
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Play className="h-4 w-4 text-primary ml-0.5" fill="currentColor" />
                        </div>
                      </div>
                    </Link>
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
          </>
        )}
      </div>
    </Layout>
  );
}

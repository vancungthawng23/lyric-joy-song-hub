import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Music, Calendar, Disc, Youtube } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LyricEditor } from '@/components/song/LyricEditor';
import { YouTubeEmbed } from '@/components/song/YouTubeEmbed';
import { useAuth } from '@/lib/auth';

export default function Song() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();

  const { data: song, isLoading } = useQuery({
    queryKey: ['song', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('songs')
        .select(`
          id,
          title,
          cover_image_url,
          album,
          release_year,
          youtube_url,
          artists (
            id,
            name,
            image_url
          ),
          lyrics (
            content
          )
        `)
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <Skeleton className="h-8 w-32 mb-8" />
          <div className="flex flex-col lg:flex-row gap-8">
            <Skeleton className="w-full lg:w-80 aspect-square rounded-lg" />
            <div className="flex-1 space-y-4">
              <Skeleton className="h-12 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-96 w-full mt-8" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!song) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">Song not found</h1>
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

        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
          {/* Cover Image */}
          <div className="w-full lg:w-80 flex-shrink-0">
            <div className="aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-secondary to-muted shadow-lg">
              {song.cover_image_url ? (
                <img
                  src={song.cover_image_url}
                  alt={`${song.title} cover`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10">
                  <Music className="w-20 h-20 text-primary/30" />
                </div>
              )}
            </div>
          </div>

          {/* Song Info and Lyrics */}
          <div className="flex-1">
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              {song.title}
            </h1>
            
            <Link
              to={`/artist/${song.artists?.id}`}
              className="inline-flex items-center gap-3 group"
            >
              <Avatar className="h-10 w-10 ring-2 ring-background shadow-md group-hover:ring-primary/30 transition-all">
                <AvatarImage 
                  src={song.artists?.image_url || undefined} 
                  alt={song.artists?.name}
                  className="object-cover"
                />
                <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary font-semibold text-sm">
                  {song.artists?.name?.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-xl text-primary group-hover:underline">
                {song.artists?.name}
              </span>
            </Link>

            {/* Metadata */}
            <div className="flex flex-wrap gap-4 mt-4 text-muted-foreground">
              {song.album && (
                <div className="flex items-center gap-2">
                  <Disc className="h-4 w-4" />
                  <span>{song.album}</span>
                </div>
              )}
              {song.release_year && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>{song.release_year}</span>
                </div>
              )}
            </div>

            {/* YouTube Video */}
            {song.youtube_url && (
              <div className="mt-8">
                <div className="flex items-center gap-2 mb-4">
                  <Youtube className="h-5 w-5 text-red-500" />
                  <h2 className="text-xl font-display font-semibold">Listen</h2>
                </div>
                <YouTubeEmbed url={song.youtube_url} title={song.title} />
              </div>
            )}

            {/* Lyrics */}
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-display font-semibold">Lyrics</h2>
                {isAdmin && (
                  <LyricEditor
                    songId={song.id}
                    currentLyrics={song.lyrics?.[0]?.content || null}
                    currentYoutubeUrl={song.youtube_url || null}
                    hasExistingLyrics={!!song.lyrics?.[0]?.content}
                  />
                )}
              </div>
              <div className="bg-card rounded-lg p-6 border border-border/50">
                {song.lyrics?.[0]?.content ? (
                  <div className="lyrics-text text-foreground/90 whitespace-pre-wrap">
                    {song.lyrics[0].content}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    Lyrics not available yet. Check back soon!
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

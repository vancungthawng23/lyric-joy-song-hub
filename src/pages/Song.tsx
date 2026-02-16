import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Disc, Youtube, Eye, Lock, ChevronDown, Mic } from 'lucide-react';
import { ShareButtons } from '@/components/song/ShareButtons';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { LyricEditor } from '@/components/song/LyricEditor';
import { YouTubeEmbed } from '@/components/song/YouTubeEmbed';
import { useAuth } from '@/lib/auth';
import { useSongTags } from '@/hooks/useTags';
import { useSongLanguages } from '@/hooks/useLanguages';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// Helper to get lyrics content whether it's an array or single object
const getLyricsContent = (lyrics: { content: string }[] | { content: string } | null | undefined): string | null => {
  if (!lyrics) return null;
  if (Array.isArray(lyrics)) {
    return lyrics[0]?.content || null;
  }
  return lyrics.content || null;
};

export default function Song() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin, user, signInWithGoogle } = useAuth();
  const { data: songTags = [] } = useSongTags(id);
  const { data: songLanguages = [] } = useSongLanguages(id);
  const [videoType, setVideoType] = useState<'regular' | 'karaoke'>('regular');
  const [videoTypeInitialized, setVideoTypeInitialized] = useState(false);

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
          karaoke_youtube_url,
          view_count,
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

  // Default to karaoke if available
  useEffect(() => {
    if (song && !videoTypeInitialized) {
      setVideoType(song.karaoke_youtube_url ? 'karaoke' : 'regular');
      setVideoTypeInitialized(true);
    }
  }, [song, videoTypeInitialized]);

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          {/* Back button skeleton - matches actual button size */}
          <Skeleton className="h-9 w-24 mb-6 -ml-2 rounded-md" />

          <div className="max-w-3xl mx-auto">
            {/* Song Header skeleton */}
            <div className="space-y-4">
              {/* Title skeleton - matches text-3xl md:text-4xl */}
              <Skeleton className="h-10 md:h-12 w-3/4" />
              
              {/* Artist and metadata row */}
              <div className="flex items-center gap-4">
                <div className="inline-flex items-center gap-2.5">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <Skeleton className="h-5 w-32" />
                </div>
                <div className="flex items-center gap-3 border-l border-border pl-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-12" />
                </div>
              </div>
            </div>

            {/* YouTube section skeleton */}
            <div className="mt-8">
              <div className="flex items-center gap-2 mb-4">
                <Skeleton className="h-5 w-5 rounded" />
                <Skeleton className="h-7 w-16" />
              </div>
              <Skeleton className="w-full aspect-video rounded-lg" />
            </div>

            {/* Lyrics section skeleton */}
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <Skeleton className="h-7 w-16" />
              </div>
              <div className="bg-card rounded-lg p-6 border border-border/50">
                <div className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-11/12" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-11/12" />
                  <Skeleton className="h-4 w-4/5" />
                </div>
              </div>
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
        <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
          <Link to="/search">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Search
          </Link>
        </Button>

        <div className="max-w-3xl mx-auto">
          {/* Song Header */}
          <div className="space-y-4">
            <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground">
              {song.title}
            </h1>
            
            <div className="flex items-center gap-4">
              <Link
                to={`/artist/${song.artists?.id}`}
                className="inline-flex items-center gap-2.5 group"
              >
                <Avatar className="h-9 w-9 ring-2 ring-border group-hover:ring-primary/50 transition-all">
                  <AvatarImage 
                    src={song.artists?.image_url || undefined} 
                    alt={song.artists?.name}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary font-semibold text-xs">
                    {song.artists?.name?.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="text-base font-medium text-primary group-hover:underline">
                  {song.artists?.name}
                </span>
              </Link>

              {/* Metadata inline */}
              {(song.album || song.release_year || song.view_count > 0) && (
                <div className="flex items-center gap-3 text-sm text-muted-foreground border-l border-border pl-4">
                  {song.album && (
                    <div className="flex items-center gap-1.5">
                      <Disc className="h-3.5 w-3.5" />
                      <span>{song.album}</span>
                    </div>
                  )}
                  {song.release_year && (
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{song.release_year}</span>
                    </div>
                  )}
                  {song.view_count > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Eye className="h-3.5 w-3.5" />
                      <span>{song.view_count.toLocaleString()} {song.view_count === 1 ? 'view' : 'views'}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Tags & Languages */}
            {(songTags.length > 0 || songLanguages.length > 0) && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {songTags.map(tag => (
                  <Badge key={tag.id} variant="secondary">{tag.name}</Badge>
                ))}
                {songLanguages.map(lang => (
                  <Badge key={lang.id} variant="outline">{lang.name}</Badge>
                ))}
              </div>
            )}

            {/* Share Buttons */}
            <div className="mt-4">
              <ShareButtons songId={song.id} songTitle={song.title} artistName={song.artists?.name || 'Unknown'} />
            </div>
          </div>

          {/* YouTube Video */}
          {(song.youtube_url || song.karaoke_youtube_url) && user && (
            <div className="mt-8">
              <div className="flex items-center gap-2 mb-4">
                {song.karaoke_youtube_url && song.youtube_url ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="gap-2">
                        {videoType === 'regular' ? (
                          <>
                            <Youtube className="h-4 w-4 text-red-500" />
                            Original
                          </>
                        ) : (
                          <>
                            <Mic className="h-4 w-4 text-purple-500" />
                            Karaoke
                          </>
                        )}
                        <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuItem onClick={() => setVideoType('regular')} className="gap-2">
                        <Youtube className="h-4 w-4 text-red-500" />
                        Original
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setVideoType('karaoke')} className="gap-2">
                        <Mic className="h-4 w-4 text-purple-500" />
                        Karaoke
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <>
                    <Youtube className="h-5 w-5 text-red-500" />
                    <h2 className="text-xl font-display font-semibold">Listen</h2>
                  </>
                )}
              </div>
              <YouTubeEmbed
                url={(videoType === 'karaoke' && song.karaoke_youtube_url) ? song.karaoke_youtube_url : song.youtube_url!}
                title={song.title}
                songId={song.id}
                key={videoType}
              />
            </div>
          )}

          {/* Lyrics */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-semibold">Lyrics</h2>
              {isAdmin && (
                <LyricEditor
                  songId={song.id}
                  currentLyrics={getLyricsContent(song.lyrics)}
                  currentYoutubeUrl={song.youtube_url || null}
                  currentKaraokeYoutubeUrl={song.karaoke_youtube_url || null}
                  hasExistingLyrics={!!getLyricsContent(song.lyrics)}
                />
              )}
            </div>

            {user ? (
              <div className="bg-card rounded-lg p-6 border border-border/50">
                {getLyricsContent(song.lyrics) ? (
                  <div className="lyrics-text text-foreground/90 whitespace-pre-wrap">
                    {getLyricsContent(song.lyrics)}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    Lyrics not available yet. Check back soon!
                  </p>
                )}
              </div>
            ) : (
              <div className="relative rounded-lg overflow-hidden max-h-[320px]">
                {/* Blurred actual content - capped height */}
                <div className="bg-card rounded-lg p-6 border border-border/50 select-none pointer-events-none max-h-[320px] overflow-hidden" aria-hidden="true">
                  <div className="lyrics-text text-foreground/90 whitespace-pre-wrap leading-relaxed" style={{ filter: 'blur(5px)' }}>
                    {getLyricsContent(song.lyrics) || 
                      "I've been walking down this road alone\nSearching for a place to call my own\nThe stars above they guide my way\nThrough the darkness into day\n\nHold on to what you believe\nDon't let the world make you leave\nEvery step you take is closer now\nTo finding what you need somehow\n\nThe morning light breaks through the rain\nWashing away yesterday's pain\nI hear your voice inside my mind\nA melody so undefined"}
                  </div>
                </div>

                {/* Sign-in overlay - positioned at top */}
                <div className="absolute inset-0 flex flex-col items-center justify-start pt-8 rounded-lg" style={{ background: 'linear-gradient(to bottom, hsl(var(--background) / 0.1) 0%, hsl(var(--background) / 0.6) 30%, hsl(var(--background) / 0.95) 80%)' }}>
                  <div className="flex flex-col items-center gap-3 max-w-sm text-center px-6">
                    <div className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center">
                      <Lock className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="text-lg font-display font-bold">
                      Sign in to view lyrics
                    </h3>
                    <p className="text-muted-foreground text-sm">
                      Create a free account to unlock full lyrics for all your favorite songs.
                    </p>
                    <Button onClick={signInWithGoogle} className="glow-effect mt-1" size="sm">
                      Sign in with Google
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

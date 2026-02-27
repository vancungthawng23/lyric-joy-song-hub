import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';

interface YouTubeEmbedProps {
  url: string;
  title: string;
  songId: string;
}

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\s?]+)/,
    /youtube\.com\/watch\?.*v=([^&\s]+)/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  
  return null;
}

export function YouTubeEmbed({ url, title, songId }: YouTubeEmbedProps) {
  const videoId = extractVideoId(url);
  const playerRef = useRef<YT.Player | null>(null);
  const hasTrackedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const incrementViewCount = useCallback(async () => {
    // Don't track views for admin users
    if (isAdmin) return;
    if (hasTrackedRef.current) return;
    hasTrackedRef.current = true;
    
    try {
      await supabase.rpc('increment_song_view_count', { song_id: songId });
      // Refresh the song data so the UI updates with the new count
      queryClient.invalidateQueries({ queryKey: ['song', songId] });
    } catch (error) {
      console.error('Failed to track view:', error);
    }
  }, [songId, isAdmin, queryClient]);

  useEffect(() => {
    if (!videoId) return;

    // Load YouTube IFrame API if not already loaded
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
    }

    const initPlayer = () => {
      if (!containerRef.current) return;
      
      playerRef.current = new window.YT.Player(containerRef.current, {
        videoId,
        playerVars: {
          rel: 0,
        },
        events: {
          onStateChange: (event: YT.OnStateChangeEvent) => {
            // Track when video starts playing (state 1 = playing)
            if (event.data === window.YT.PlayerState.PLAYING) {
              incrementViewCount();
            }
          },
        },
      });
    };

    // Wait for API to be ready
    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      window.onYouTubeIframeAPIReady = initPlayer;
    }

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [videoId, incrementViewCount]);

  // Reset tracking when song changes
  useEffect(() => {
    hasTrackedRef.current = false;
  }, [songId]);

  if (!videoId) {
    return (
      <div className="w-full aspect-video bg-muted rounded-lg flex items-center justify-center">
        <p className="text-muted-foreground text-sm">Invalid YouTube URL</p>
      </div>
    );
  }
  
  return (
    <div className="w-full aspect-video rounded-lg overflow-hidden bg-muted">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}

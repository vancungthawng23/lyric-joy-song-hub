import { Search, Music2, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

export function HeroSection() {
  const { data: stats } = useQuery({
    queryKey: ['home-stats'],
    queryFn: async () => {
      const [songsResult, artistsResult] = await Promise.all([
        supabase.from('songs').select('id', { count: 'exact', head: true }),
        supabase.from('artists').select('id', { count: 'exact', head: true }),
      ]);
      
      return {
        songs: songsResult.count || 0,
        artists: artistsResult.count || 0,
      };
    },
  });
  return (
    <section className="relative min-h-[70vh] flex items-center justify-center overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-hero-pattern" />
      <div 
        className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, hsl(265 89% 65% / 0.15) 0%, transparent 70%)' }}
      />
      <div 
        className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, hsl(180 70% 50% / 0.1) 0%, transparent 70%)' }}
      />

      <div className="container mx-auto px-4 py-20 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-8 animate-fade-in">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm text-primary font-medium">Discover the words behind the music</span>
          </div>

          {/* Main Title */}
          <h1 className="text-5xl md:text-7xl font-display font-bold mb-6 animate-slide-up">
            Every Song Has a{' '}
            <span className="gradient-text">Story</span>
          </h1>

          {/* Subtitle */}
          <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: '0.1s' }}>
            Explore lyrics from your favorite artists, discover new music, and connect with the poetry of sound.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <Button asChild size="lg" className="glow-effect text-lg px-8">
              <Link to="/search">
                <Search className="mr-2 h-5 w-5" />
                Search Lyrics
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="text-lg px-8">
              <Link to="/donate">
                <Music2 className="mr-2 h-5 w-5" />
                Support Us
              </Link>
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-8 mt-16 max-w-sm mx-auto animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <div className="text-center">
              <div className="text-3xl font-display font-bold gradient-text">{stats?.songs || 0}+</div>
              <div className="text-sm text-muted-foreground">Songs</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-display font-bold gradient-text">{stats?.artists || 0}+</div>
              <div className="text-sm text-muted-foreground">Artists</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

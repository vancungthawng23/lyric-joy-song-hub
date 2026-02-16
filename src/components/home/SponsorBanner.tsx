import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

const BANNER_DISMISSED_KEY = 'lyricverse_sponsor_banner_dismissed';

interface Sponsor {
  id: string;
  name: string;
  emoji: string;
  image_url: string | null;
}

interface BannerSettings {
  banner_title: string;
  banner_description: string;
  banner_sponsor_label: string;
  banner_cta_text: string;
  banner_dismiss_text: string;
  banner_icon_url: string | null;
}

export function SponsorBanner() {
  const [isOpen, setIsOpen] = useState(false);

  const { data: sponsors } = useQuery({
    queryKey: ['sponsors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sponsors')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as Sponsor[];
    },
  });

const { data: bannerSettings } = useQuery({
    queryKey: ['banner-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('banner_title, banner_description, banner_sponsor_label, banner_cta_text, banner_dismiss_text, banner_icon_url')
        .single();
      if (error) return null;
      return data as BannerSettings;
    },
  });

  const title = bannerSettings?.banner_title || 'Welcome to LyricVerse!';
  const description = bannerSettings?.banner_description || 'Your ultimate destination for song lyrics. Discover, search, and enjoy lyrics from your favorite artists.';
  const sponsorLabel = bannerSettings?.banner_sponsor_label || 'Proudly sponsored by';
  const ctaText = bannerSettings?.banner_cta_text || 'Start Exploring';
  const dismissText = bannerSettings?.banner_dismiss_text || 'Maybe Later';

  useEffect(() => {
    if (sponsors && sponsors.length > 0) {
      const dismissed = localStorage.getItem(BANNER_DISMISSED_KEY);
      if (!dismissed) {
        const timer = setTimeout(() => setIsOpen(true), 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [sponsors]);

  const handleDismiss = () => {
    setIsOpen(false);
    localStorage.setItem(BANNER_DISMISSED_KEY, 'true');
  };

  if (!sponsors || sponsors.length === 0) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-lg md:max-w-xl border-primary/20 bg-gradient-to-br from-card to-secondary/30">
        <button
          onClick={handleDismiss}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </button>
        
        <DialogHeader className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center overflow-hidden">
            {bannerSettings?.banner_icon_url ? (
              <img src={bannerSettings.banner_icon_url} alt="Banner icon" className="w-full h-full object-cover" />
            ) : (
              <span className="text-3xl">🎵</span>
            )}
          </div>
          <DialogTitle className="text-2xl sm:text-3xl gradient-text">
            {title}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-base sm:text-lg">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 p-5 rounded-lg bg-secondary/50 border border-border/50">
          <p className="text-sm text-center text-muted-foreground mb-4">
            {sponsorLabel}
          </p>
          <div className="flex items-center justify-center gap-8 flex-wrap">
            {sponsors.map((sponsor) => (
              <div key={sponsor.id} className="text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-primary/20 flex items-center justify-center mb-2 mx-auto overflow-hidden">
                  {sponsor.image_url ? (
                    <img
                      src={sponsor.image_url}
                      alt={sponsor.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <span className="text-2xl sm:text-3xl">{sponsor.emoji}</span>
                  )}
                </div>
                <span className="text-sm text-muted-foreground">{sponsor.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 mt-4">
          <Button onClick={handleDismiss} size="lg" className="w-full glow-effect text-base">
            {ctaText}
          </Button>
          <Button variant="ghost" onClick={handleDismiss} className="w-full text-muted-foreground">
            {dismissText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

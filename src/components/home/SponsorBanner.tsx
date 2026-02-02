import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

const BANNER_DISMISSED_KEY = 'lyricverse_sponsor_banner_dismissed';

export function SponsorBanner() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem(BANNER_DISMISSED_KEY);
    if (!dismissed) {
      // Show banner after a short delay for better UX
      const timer = setTimeout(() => setIsOpen(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    setIsOpen(false);
    localStorage.setItem(BANNER_DISMISSED_KEY, 'true');
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md border-primary/20 bg-gradient-to-br from-card to-secondary/30">
        <button
          onClick={handleDismiss}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </button>
        
        <DialogHeader className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <span className="text-2xl">🎵</span>
          </div>
          <DialogTitle className="text-2xl gradient-text">
            Welcome to LyricVerse!
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-base">
            Your ultimate destination for song lyrics. Discover, search, and enjoy lyrics from your favorite artists.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 p-4 rounded-lg bg-secondary/50 border border-border/50">
          <p className="text-sm text-center text-muted-foreground mb-3">
            Proudly sponsored by
          </p>
          <div className="flex items-center justify-center gap-6">
            <div className="text-center">
              <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center mb-2 mx-auto">
                <span className="text-xl">🎧</span>
              </div>
              <span className="text-xs text-muted-foreground">MusicPro</span>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center mb-2 mx-auto">
                <span className="text-xl">🎤</span>
              </div>
              <span className="text-xs text-muted-foreground">SingAlong</span>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center mb-2 mx-auto">
                <span className="text-xl">📀</span>
              </div>
              <span className="text-xs text-muted-foreground">BeatMaker</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 mt-4">
          <Button onClick={handleDismiss} className="w-full glow-effect">
            Start Exploring
          </Button>
          <Button variant="ghost" onClick={handleDismiss} className="w-full text-muted-foreground">
            Maybe Later
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

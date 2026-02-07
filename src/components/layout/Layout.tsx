import { ReactNode } from 'react';
import { Navbar } from './Navbar';
import { ScrollToTop } from '@/components/shared/ScrollToTop';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-16">
        {children}
      </main>
      <footer className="border-t border-border/50 py-8 mt-16">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p className="text-sm">
            © {new Date().getFullYear()} Vakok Lyric. All rights reserved.
          </p>
          <p className="text-xs mt-2">
            Made with ♥ for music lovers everywhere
          </p>
        </div>
      </footer>
      <ScrollToTop />
    </div>
  );
}

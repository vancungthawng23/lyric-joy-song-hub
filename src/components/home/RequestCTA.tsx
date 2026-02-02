import { Music, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';

export function RequestCTA() {
  const { user, signInWithGoogle } = useAuth();

  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <div className="relative rounded-2xl overflow-hidden">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-accent/10 to-primary/20" />
          <div className="absolute inset-0 bg-hero-pattern opacity-50" />
          
          <div className="relative px-8 py-16 md:px-16 md:py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-6">
              <Music className="w-8 h-8 text-primary" />
            </div>
            
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              Can't Find Your Song?
            </h2>
            
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Request any song or lyrics you'd like to see added. Our team reviews every submission and adds popular requests to our collection.
            </p>
            
            {user ? (
              <Button asChild size="lg" className="glow-effect">
                <Link to="/request">
                  Submit a Request
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            ) : (
              <Button onClick={signInWithGoogle} size="lg" className="glow-effect">
                Sign in to Submit Requests
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

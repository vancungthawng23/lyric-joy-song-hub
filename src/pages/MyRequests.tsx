import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Clock, CheckCircle, XCircle, Plus, Music } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth';

const statusConfig = {
  pending: {
    label: 'Pending',
    icon: Clock,
    variant: 'secondary' as const,
  },
  approved: {
    label: 'Approved',
    icon: CheckCircle,
    variant: 'default' as const,
  },
  rejected: {
    label: 'Rejected',
    icon: XCircle,
    variant: 'destructive' as const,
  },
};

export default function MyRequests() {
  const { user, signInWithGoogle } = useAuth();

  const { data: requests, isLoading } = useQuery({
    queryKey: ['my-requests', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('song_requests')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  if (!user) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 text-center">
          <div className="max-w-md mx-auto">
            <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-6">
              <Music className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-3xl font-display font-bold mb-4">Sign In Required</h1>
            <p className="text-muted-foreground mb-8">
              Please sign in with your Google account to view your requests.
            </p>
            <Button onClick={signInWithGoogle} size="lg" className="glow-effect">
              Sign in with Google
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold">My Requests</h1>
            <p className="text-muted-foreground">Track the status of your song requests</p>
          </div>
          <Button asChild className="glow-effect">
            <Link to="/request">
              <Plus className="mr-2 h-4 w-4" />
              New Request
            </Link>
          </Button>
        </div>

        {/* Requests List */}
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        ) : requests && requests.length > 0 ? (
          <div className="space-y-4">
            {requests.map((request) => {
              const config = statusConfig[request.status as keyof typeof statusConfig];
              const StatusIcon = config.icon;

              return (
                <Card key={request.id} className="border-border/50 bg-card/50">
                  <CardContent className="p-6">
                    <div className="flex flex-col sm:flex-row justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-lg">{request.song_title}</h3>
                          <Badge variant={config.variant} className="flex items-center gap-1">
                            <StatusIcon className="h-3 w-3" />
                            {config.label}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground">{request.artist_name}</p>
                        {request.additional_info && (
                          <p className="text-sm text-muted-foreground/70 mt-2">
                            {request.additional_info}
                          </p>
                        )}
                        {request.admin_notes && request.status !== 'pending' && (
                          <div className="mt-3 p-3 rounded bg-muted/50 text-sm">
                            <span className="font-medium">Admin note: </span>
                            {request.admin_notes}
                          </div>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(request.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
              <Music className="w-10 h-10 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold mb-2">No requests yet</h2>
            <p className="text-muted-foreground mb-6">
              Start by submitting your first song request
            </p>
            <Button asChild className="glow-effect">
              <Link to="/request">
                <Plus className="mr-2 h-4 w-4" />
                New Request
              </Link>
            </Button>
          </div>
        )}
      </div>
    </Layout>
  );
}

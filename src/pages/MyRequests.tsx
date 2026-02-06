import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Clock, CheckCircle, XCircle, Plus, Music, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const statusConfig = {
  pending: {
    label: 'Under Review',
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
  const queryClient = useQueryClient();
  const [viewedNotifications, setViewedNotifications] = useState<Set<string>>(new Set());

  // Fetch pending requests
  const { data: pendingRequests, isLoading: isLoadingPending } = useQuery({
    queryKey: ['my-pending-requests', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('song_requests')
        .select('*')
        .eq('user_id', user!.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Fetch processed notifications (unviewed OR viewed within 24 hours)
  const { data: processedNotifications, isLoading: isLoadingNotifications } = useQuery({
    queryKey: ['my-processed-notifications', user?.id],
    queryFn: async () => {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      
      const { data, error } = await supabase
        .from('song_requests')
        .select('*')
        .eq('user_id', user!.id)
        .neq('status', 'pending')
        .or(`user_viewed_at.is.null,user_viewed_at.gt.${twentyFourHoursAgo}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Mark notification as viewed mutation (don't invalidate immediately to keep showing)
  const markViewedMutation = useMutation({
    mutationFn: async (requestId: string) => {
      const { error } = await supabase
        .from('song_requests')
        .update({ user_viewed_at: new Date().toISOString() })
        .eq('id', requestId);

      if (error) throw error;
    },
    onSuccess: () => {
      // Only invalidate the unviewed count for navbar badge
      queryClient.invalidateQueries({ queryKey: ['unviewed-notifications-count'] });
    },
  });

  // Delete processed request mutation
  const deleteMutation = useMutation({
    mutationFn: async (requestId: string) => {
      const { error } = await supabase
        .from('song_requests')
        .delete()
        .eq('id', requestId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-processed-notifications', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['unviewed-notifications-count'] });
    },
  });

  // Delete notifications older than 24 hours on page load
  useEffect(() => {
    if (!user) return;

    const deleteOldNotifications = async () => {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      
      await supabase
        .from('song_requests')
        .delete()
        .eq('user_id', user.id)
        .neq('status', 'pending')
        .not('user_viewed_at', 'is', null)
        .lt('user_viewed_at', twentyFourHoursAgo);
    };

    deleteOldNotifications();
  }, [user]);

  // Mark notifications as viewed when displayed
  useEffect(() => {
    if (!processedNotifications || processedNotifications.length === 0) return;

    const newlyViewed = processedNotifications.filter(
      (n) => !viewedNotifications.has(n.id)
    );

    if (newlyViewed.length === 0) return;

    // Mark as viewed locally immediately
    setViewedNotifications((prev) => {
      const next = new Set(prev);
      newlyViewed.forEach((n) => next.add(n.id));
      return next;
    });

    // Mark as viewed in database (will be deleted after 24 hours)
    newlyViewed.forEach((notification) => {
      markViewedMutation.mutate(notification.id);
    });
  }, [processedNotifications]);

  const handleDismiss = (requestId: string) => {
    deleteMutation.mutate(requestId);
  };

  const isLoading = isLoadingPending || isLoadingNotifications;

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
        {/* Processed Notifications */}
        {processedNotifications && processedNotifications.length > 0 && (
          <div className="mb-8 space-y-3">
            {processedNotifications.map((notification) => {
              const isApproved = notification.status === 'approved';
              return (
                <Alert
                  key={notification.id}
                  variant={isApproved ? 'default' : 'destructive'}
                  className={`relative ${isApproved ? 'border-green-500/50 bg-green-500/10' : ''}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      {isApproved ? (
                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 mt-0.5" />
                      )}
                      <div>
                        <AlertTitle className="mb-1">
                          {isApproved
                            ? `Your request for "${notification.song_title}" was approved!`
                            : `Your request for "${notification.song_title}" was not approved`}
                        </AlertTitle>
                        <AlertDescription className="text-sm">
                          <span className="text-muted-foreground">by {notification.artist_name}</span>
                          {notification.admin_notes && (
                            <p className="mt-1 text-foreground/80">
                              <span className="font-medium">Note:</span> {notification.admin_notes}
                            </p>
                          )}
                        </AlertDescription>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 h-8 w-8"
                      onClick={() => handleDismiss(notification.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 ml-8">
                    This notification will be removed in 24 hours
                  </p>
                </Alert>
              );
            })}
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold">My Requests</h1>
            <p className="text-muted-foreground">
              {pendingRequests && pendingRequests.length > 0
                ? `You have ${pendingRequests.length} pending request${pendingRequests.length > 1 ? 's' : ''}`
                : 'Track the status of your song requests'}
            </p>
          </div>
          <Button asChild className="glow-effect">
            <Link to="/request">
              <Plus className="mr-2 h-4 w-4" />
              New Request
            </Link>
          </Button>
        </div>

        {/* Pending Requests List */}
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        ) : pendingRequests && pendingRequests.length > 0 ? (
          <div className="space-y-4">
            {pendingRequests.map((request) => {
              const config = statusConfig.pending;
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
            <h2 className="text-xl font-semibold mb-2">No pending requests</h2>
            <p className="text-muted-foreground mb-6">
              Submit a song request to see it here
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

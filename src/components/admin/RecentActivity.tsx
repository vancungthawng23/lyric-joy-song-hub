import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { User, Music, CreditCard, FileText } from 'lucide-react';

interface ActivityItem {
  type: 'user' | 'song' | 'donation' | 'request';
  title: string;
  description: string;
  timestamp: string;
}

export function RecentActivity() {
  const { data: activities, isLoading } = useQuery({
    queryKey: ['recent-activity'],
    queryFn: async () => {
      const [usersResult, songsResult, donationsResult, requestsResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('display_name, created_at')
          .order('created_at', { ascending: false })
          .limit(3),
        supabase
          .from('songs')
          .select('title, created_at')
          .order('created_at', { ascending: false })
          .limit(3),
        supabase
          .from('donations')
          .select('amount_cents, status, created_at')
          .eq('status', 'completed')
          .order('created_at', { ascending: false })
          .limit(3),
        supabase
          .from('song_requests')
          .select('song_title, artist_name, created_at')
          .order('created_at', { ascending: false })
          .limit(3),
      ]);

      const activities: ActivityItem[] = [];

      usersResult.data?.forEach(user => {
        activities.push({
          type: 'user',
          title: 'New User',
          description: user.display_name || 'Anonymous',
          timestamp: user.created_at,
        });
      });

      songsResult.data?.forEach(song => {
        activities.push({
          type: 'song',
          title: 'Song Added',
          description: song.title,
          timestamp: song.created_at,
        });
      });

      donationsResult.data?.forEach(donation => {
        activities.push({
          type: 'donation',
          title: 'Donation Received',
          description: `$${(donation.amount_cents / 100).toFixed(2)}`,
          timestamp: donation.created_at,
        });
      });

      requestsResult.data?.forEach(request => {
        activities.push({
          type: 'request',
          title: 'Song Request',
          description: `${request.song_title} by ${request.artist_name}`,
          timestamp: request.created_at,
        });
      });

      // Sort by timestamp and take top 10
      return activities
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 10);
    },
  });

  const iconMap = {
    user: User,
    song: Music,
    donation: CreditCard,
    request: FileText,
  };

  const colorMap = {
    user: 'bg-purple-500/10 text-purple-500',
    song: 'bg-pink-500/10 text-pink-500',
    donation: 'bg-emerald-500/10 text-emerald-500',
    request: 'bg-yellow-500/10 text-yellow-500',
  };

  if (isLoading) {
    return (
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/50 bg-card/50">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 max-h-80 overflow-y-auto">
          {activities?.length ? (
            activities.map((activity, index) => {
              const Icon = iconMap[activity.type];
              return (
                <div key={index} className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${colorMap[activity.type]}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{activity.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{activity.description}</p>
                  </div>
                  <Badge variant="outline" className="text-xs shrink-0">
                    {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                  </Badge>
                </div>
              );
            })
          ) : (
            <p className="text-center text-muted-foreground py-8">No recent activity</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

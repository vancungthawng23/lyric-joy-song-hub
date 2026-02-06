import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Users, 
  Music, 
  Mic2, 
  Eye, 
  DollarSign, 
  CreditCard,
  TrendingUp,
  FileText
} from 'lucide-react';

export function DashboardStats() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const [
        artistsResult,
        songsResult,
        usersResult,
        uniqueVisitorsResult,
        totalVisitsResult,
        donationsResult,
        pendingRequestsResult,
      ] = await Promise.all([
        supabase.from('artists').select('id', { count: 'exact', head: true }),
        supabase.from('songs').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('page_visits').select('visitor_id'),
        supabase.from('page_visits').select('id', { count: 'exact', head: true }),
        supabase.from('donations').select('amount_cents, status'),
        supabase.from('song_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);

      // Calculate unique visitors
      const uniqueVisitors = new Set(uniqueVisitorsResult.data?.map(v => v.visitor_id) || []).size;

      // Calculate successful donations
      const successfulDonations = donationsResult.data?.filter(d => d.status === 'completed') || [];
      const totalDonationAmount = successfulDonations.reduce((sum, d) => sum + d.amount_cents, 0);

      return {
        artists: artistsResult.count || 0,
        songs: songsResult.count || 0,
        users: usersResult.count || 0,
        uniqueVisitors,
        totalVisits: totalVisitsResult.count || 0,
        successfulDonations: successfulDonations.length,
        totalDonationAmount: totalDonationAmount / 100, // Convert to dollars
        pendingRequests: pendingRequestsResult.count || 0,
      };
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-24 sm:h-32 rounded-lg" />
        ))}
      </div>
    );
  }

  const statCards = [
    {
      title: 'Unique Visitors',
      value: stats?.uniqueVisitors || 0,
      icon: Eye,
      description: 'Cookie-based tracking',
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      title: 'Total Page Views',
      value: stats?.totalVisits || 0,
      icon: TrendingUp,
      description: 'Home & Search only',
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
    {
      title: 'Registered Users',
      value: stats?.users || 0,
      icon: Users,
      description: 'Total accounts',
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
    },
    {
      title: 'Total Artists',
      value: stats?.artists || 0,
      icon: Mic2,
      description: 'In database',
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
    },
    {
      title: 'Total Songs',
      value: stats?.songs || 0,
      icon: Music,
      description: 'With lyrics',
      color: 'text-pink-500',
      bgColor: 'bg-pink-500/10',
    },
    {
      title: 'Pending Requests',
      value: stats?.pendingRequests || 0,
      icon: FileText,
      description: 'Need review',
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
    },
    {
      title: 'Successful Donations',
      value: stats?.successfulDonations || 0,
      icon: CreditCard,
      description: 'Completed payments',
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
    },
    {
      title: 'Total Revenue',
      value: `$${(stats?.totalDonationAmount || 0).toFixed(2)}`,
      icon: DollarSign,
      description: 'All time donations',
      color: 'text-teal-500',
      bgColor: 'bg-teal-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
      {statCards.map((stat) => (
        <Card key={stat.title} className="border-border/50 bg-card/50 hover:bg-card/80 transition-colors overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-3 sm:p-6 sm:pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground truncate pr-2">
              {stat.title}
            </CardTitle>
            <div className={`p-1.5 sm:p-2 rounded-lg ${stat.bgColor} shrink-0`}>
              <stat.icon className={`h-3 w-3 sm:h-4 sm:w-4 ${stat.color}`} />
            </div>
          </CardHeader>
          <CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
            <div className="text-lg sm:text-2xl font-display font-bold truncate">{stat.value}</div>
            <p className="text-[10px] sm:text-xs text-muted-foreground mt-1 truncate">{stat.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, subDays, startOfDay, eachDayOfInterval } from 'date-fns';

export function VisitorChart() {
  const { data: chartData, isLoading } = useQuery({
    queryKey: ['visitor-chart'],
    queryFn: async () => {
      const endDate = new Date();
      const startDate = subDays(endDate, 6); // Last 7 days
      
      const { data: visits } = await supabase
        .from('page_visits')
        .select('created_at, visitor_id')
        .gte('created_at', startOfDay(startDate).toISOString())
        .lte('created_at', endDate.toISOString());

      // Create array of last 7 days
      const days = eachDayOfInterval({ start: startDate, end: endDate });
      
      // Group visits by day
      const visitsByDay = days.map(day => {
        const dayStart = startOfDay(day);
        const dayEnd = new Date(dayStart);
        dayEnd.setDate(dayEnd.getDate() + 1);
        
        const dayVisits = visits?.filter(v => {
          const visitDate = new Date(v.created_at);
          return visitDate >= dayStart && visitDate < dayEnd;
        }) || [];
        
        const uniqueVisitors = new Set(dayVisits.map(v => v.visitor_id)).size;
        
        return {
          date: format(day, 'MMM dd'),
          visitors: uniqueVisitors,
          pageViews: dayVisits.length,
        };
      });

      return visitsByDay;
    },
  });

  if (isLoading) {
    return (
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle>Visitor Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/50 bg-card/50">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Visitor Trends (Last 7 Days)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorPageViews" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--accent))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis 
                dataKey="date" 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12}
                tickLine={false}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                labelStyle={{ color: 'hsl(var(--foreground))' }}
              />
              <Area
                type="monotone"
                dataKey="visitors"
                stroke="hsl(var(--primary))"
                fillOpacity={1}
                fill="url(#colorVisitors)"
                name="Unique Visitors"
              />
              <Area
                type="monotone"
                dataKey="pageViews"
                stroke="hsl(var(--accent))"
                fillOpacity={1}
                fill="url(#colorPageViews)"
                name="Page Views"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

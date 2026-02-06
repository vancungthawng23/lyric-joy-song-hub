import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { MapPin, Globe, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

interface LocationCount {
  country: string | null;
  region: string | null;
  count: number;
}

const ITEMS_PER_PAGE = 10;

export function UserLocationsChart() {
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch top 10 locations
  const { data: topLocations, isLoading: loadingTop } = useQuery({
    queryKey: ['top-login-locations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_logins')
        .select('country, region');

      if (error) throw error;

      // Aggregate by country + region
      const locationMap = new Map<string, number>();
      (data || []).forEach((login) => {
        const key = `${login.country || 'Unknown'}|${login.region || 'Unknown'}`;
        locationMap.set(key, (locationMap.get(key) || 0) + 1);
      });

      const locations: LocationCount[] = Array.from(locationMap.entries())
        .map(([key, count]) => {
          const [country, region] = key.split('|');
          return { country, region, count };
        })
        .sort((a, b) => b.count - a.count);

      return locations;
    },
  });

  // Fetch all locations for pagination
  const { data: allLocations, isLoading: loadingAll } = useQuery({
    queryKey: ['all-login-locations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_logins')
        .select('country, country_code, region');

      if (error) throw error;

      // Aggregate by country + region
      const locationMap = new Map<string, { country: string; country_code: string; region: string; count: number }>();
      (data || []).forEach((login) => {
        const key = `${login.country || 'Unknown'}|${login.region || 'Unknown'}`;
        if (!locationMap.has(key)) {
          locationMap.set(key, {
            country: login.country || 'Unknown',
            country_code: login.country_code || '',
            region: login.region || 'Unknown',
            count: 0,
          });
        }
        locationMap.get(key)!.count++;
      });

      return Array.from(locationMap.values()).sort((a, b) => b.count - a.count);
    },
  });

  const totalPages = Math.ceil((allLocations?.length || 0) / ITEMS_PER_PAGE);
  const paginatedLocations = allLocations?.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const getFlagEmoji = (countryCode: string) => {
    if (!countryCode || countryCode.length !== 2) return '🌍';
    const codePoints = countryCode
      .toUpperCase()
      .split('')
      .map((char) => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
  };

  if (loadingTop || loadingAll) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    );
  }

  const top10 = topLocations?.slice(0, 10) || [];
  const maxCount = top10[0]?.count || 1;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Top 10 Locations */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-medium">
            <MapPin className="h-4 w-4 text-primary" />
            Top 10 Login Locations
          </CardTitle>
        </CardHeader>
        <CardContent>
          {top10.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No login data yet
            </p>
          ) : (
            <div className="space-y-3">
              {top10.map((location, index) => (
                <div key={`${location.country}-${location.region}`} className="flex items-center gap-3">
                  <span className="text-sm font-medium text-muted-foreground w-5">
                    {index + 1}.
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">
                        {location.region !== 'Unknown' ? `${location.region}, ` : ''}
                        {location.country}
                      </span>
                    </div>
                    <div className="mt-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${(location.count / maxCount) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">
                    {location.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* All Locations with Pagination */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-medium">
            <Globe className="h-4 w-4 text-primary" />
            All Locations
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(paginatedLocations?.length || 0) === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No login data yet
            </p>
          ) : (
            <>
              <div className="space-y-2 min-h-[280px]">
                {paginatedLocations?.map((location) => (
                  <div
                    key={`${location.country}-${location.region}`}
                    className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-lg">{getFlagEmoji(location.country_code)}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{location.country}</p>
                        <p className="text-xs text-muted-foreground truncate">{location.region}</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold tabular-nums ml-2">
                      {location.count} {location.count === 1 ? 'login' : 'logins'}
                    </span>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/50">
                  <span className="text-sm text-muted-foreground">
                    Page {currentPage} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

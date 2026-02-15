import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, ChevronLeft, ChevronRight, Music, Search, X, ArrowUpDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface ArtistWithSongCount {
  id: string;
  name: string;
  image_url: string | null;
  song_count: number;
}

interface AllArtistsListProps {
  onSelectArtist?: (artist: { id: string; name: string; image_url: string | null }) => void;
}

type SortOption = 'name-asc' | 'name-desc' | 'songs-desc' | 'songs-asc';

const ITEMS_PER_PAGE = 10;

export function AllArtistsList({ onSelectArtist }: AllArtistsListProps = {}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchFilter, setSearchFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('name-asc');

  // Reset to page 1 when search or sort changes
  const handleSearchChange = (value: string) => {
    setSearchFilter(value);
    setCurrentPage(1);
  };

  const handleSortChange = (value: SortOption) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  // Fetch total count of artists (with filter)
  const { data: totalCount } = useQuery({
    queryKey: ['all-artists-count', searchFilter],
    queryFn: async () => {
      let query = supabase
        .from('artists')
        .select('*', { count: 'exact', head: true });
      
      if (searchFilter.trim()) {
        query = query.ilike('name', `%${searchFilter.trim()}%`);
      }

      const { count, error } = await query;
      
      if (error) throw error;
      return count || 0;
    },
  });

  // Fetch artists with song counts for current page
  const { data: artists, isLoading } = useQuery({
    queryKey: ['all-artists-with-songs', currentPage, searchFilter, sortBy],
    queryFn: async () => {
      // For song count sorting, we need to fetch all matching artists first
      const isSongSort = sortBy.startsWith('songs');
      
      if (isSongSort) {
        // Fetch all artists (filtered by search) to sort by song count client-side
        let query = supabase
          .from('artists')
          .select('id, name, image_url')
          .order('name');

        if (searchFilter.trim()) {
          query = query.ilike('name', `%${searchFilter.trim()}%`);
        }

        const { data: allArtists, error: artistsError } = await query;
        
        if (artistsError) throw artistsError;
        if (!allArtists || allArtists.length === 0) return [];

        // Get song counts for all artists
        const artistIds = allArtists.map(a => a.id);
        const { data: songCounts, error: songsError } = await supabase
          .from('songs')
          .select('artist_id')
          .in('artist_id', artistIds);
        
        if (songsError) throw songsError;

        // Count songs per artist
        const countMap = new Map<string, number>();
        songCounts?.forEach(song => {
          countMap.set(song.artist_id, (countMap.get(song.artist_id) || 0) + 1);
        });

        // Map and sort by song count
        const artistsWithCounts = allArtists.map(artist => ({
          ...artist,
          song_count: countMap.get(artist.id) || 0,
        }));

        artistsWithCounts.sort((a, b) => {
          if (sortBy === 'songs-desc') {
            return b.song_count - a.song_count;
          }
          return a.song_count - b.song_count;
        });

        // Paginate
        const from = (currentPage - 1) * ITEMS_PER_PAGE;
        return artistsWithCounts.slice(from, from + ITEMS_PER_PAGE) as ArtistWithSongCount[];
      } else {
        // Sort by name - can be done server-side
        const from = (currentPage - 1) * ITEMS_PER_PAGE;
        const to = from + ITEMS_PER_PAGE - 1;

        let query = supabase
          .from('artists')
          .select('id, name, image_url')
          .order('name', { ascending: sortBy === 'name-asc' })
          .range(from, to);

        if (searchFilter.trim()) {
          query = query.ilike('name', `%${searchFilter.trim()}%`);
        }

        const { data: artistsData, error: artistsError } = await query;
        
        if (artistsError) throw artistsError;
        if (!artistsData || artistsData.length === 0) return [];

        // Get song counts for these artists
        const artistIds = artistsData.map(a => a.id);
        const { data: songCounts, error: songsError } = await supabase
          .from('songs')
          .select('artist_id')
          .in('artist_id', artistIds);
        
        if (songsError) throw songsError;

        // Count songs per artist
        const countMap = new Map<string, number>();
        songCounts?.forEach(song => {
          countMap.set(song.artist_id, (countMap.get(song.artist_id) || 0) + 1);
        });

        return artistsData.map(artist => ({
          ...artist,
          song_count: countMap.get(artist.id) || 0,
        })) as ArtistWithSongCount[];
      }
    },
  });

  const totalPages = Math.ceil((totalCount || 0) / ITEMS_PER_PAGE);

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  return (
    <Card className="border-border/50 bg-card/50 mt-8">
      <CardHeader>
        <div className="flex flex-col gap-4">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            All Artists
            {totalCount !== undefined && (
              <span className="text-sm font-normal text-muted-foreground">
                ({totalCount} {searchFilter ? 'found' : 'total'})
              </span>
            )}
          </CardTitle>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Filter artists..."
                value={searchFilter}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10 pr-8"
              />
              {searchFilter && (
                <button
                  onClick={() => handleSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Select value={sortBy} onValueChange={(v) => handleSortChange(v as SortOption)}>
              <SelectTrigger className="w-full sm:w-48">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Sort by..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                <SelectItem value="songs-desc">Most Songs</SelectItem>
                <SelectItem value="songs-asc">Least Songs</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : artists && artists.length > 0 ? (
          <>
            <div className="space-y-2">
              {artists.map((artist) => {
                const content = (
                  <>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={artist.image_url || undefined} alt={artist.name} />
                        <AvatarFallback className="bg-primary/20 text-primary font-semibold">
                          {artist.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{artist.name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Music className="h-4 w-4" />
                      <span className="text-sm font-medium">
                        {artist.song_count} {artist.song_count === 1 ? 'song' : 'songs'}
                      </span>
                    </div>
                  </>
                );

                return onSelectArtist ? (
                  <button
                    key={artist.id}
                    onClick={() => onSelectArtist(artist)}
                    className="w-full flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-left"
                  >
                    {content}
                  </button>
                ) : (
                  <Link
                    key={artist.id}
                    to={`/artist/${artist.id}`}
                    className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    {content}
                  </Link>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-border/50">
                <p className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePrevPage}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No artists yet</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

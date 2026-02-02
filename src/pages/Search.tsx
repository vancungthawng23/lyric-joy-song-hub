import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search as SearchIcon, Filter, X, Music } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Song {
  id: string;
  title: string;
  cover_image_url: string | null;
  album: string | null;
  artists: {
    id: string;
    name: string;
  };
}

interface Artist {
  id: string;
  name: string;
}

export default function Search() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArtist, setSelectedArtist] = useState<string>('all');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  // Debounce search input
  useMemo(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch all artists for filter dropdown
  const { data: artists } = useQuery({
    queryKey: ['artists-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('artists')
        .select('id, name')
        .order('name');
      
      if (error) throw error;
      return data as Artist[];
    },
  });

  // Search songs with filters
  const { data: songs, isLoading } = useQuery({
    queryKey: ['search-songs', debouncedQuery, selectedArtist],
    queryFn: async () => {
      let query = supabase
        .from('songs')
        .select(`
          id,
          title,
          cover_image_url,
          album,
          artists!inner (
            id,
            name
          )
        `);

      // Apply artist filter
      if (selectedArtist && selectedArtist !== 'all') {
        query = query.eq('artist_id', selectedArtist);
      }

      // Apply text search on title only (PostgREST doesn't support or filters on related tables)
      if (debouncedQuery.trim()) {
        query = query.ilike('title', `%${debouncedQuery}%`);
      }

      query = query.order('title').limit(50);

      const { data, error } = await query;
      
      if (error) throw error;
      return data as Song[];
    },
  });

  // Also search by artist name client-side when there's a query but no artist filter
  const { data: artistMatchedSongs } = useQuery({
    queryKey: ['search-songs-by-artist', debouncedQuery, selectedArtist],
    queryFn: async () => {
      if (!debouncedQuery.trim() || (selectedArtist && selectedArtist !== 'all')) {
        return [];
      }

      const { data, error } = await supabase
        .from('songs')
        .select(`
          id,
          title,
          cover_image_url,
          album,
          artists!inner (
            id,
            name
          )
        `)
        .ilike('artists.name', `%${debouncedQuery}%`)
        .order('title')
        .limit(50);
      
      if (error) throw error;
      return data as Song[];
    },
    enabled: !!debouncedQuery.trim() && (!selectedArtist || selectedArtist === 'all'),
  });

  // Merge and deduplicate results
  const mergedSongs = useMemo(() => {
    if (!songs) return [];
    if (!artistMatchedSongs || artistMatchedSongs.length === 0) return songs;
    
    const songIds = new Set(songs.map(s => s.id));
    const uniqueArtistMatches = artistMatchedSongs.filter(s => !songIds.has(s.id));
    return [...songs, ...uniqueArtistMatches].sort((a, b) => a.title.localeCompare(b.title));
  }, [songs, artistMatchedSongs]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedArtist('all');
  };

  const hasActiveFilters = searchQuery || (selectedArtist && selectedArtist !== 'all');

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
            Search <span className="gradient-text">Lyrics</span>
          </h1>
          <p className="text-lg text-muted-foreground">
            Find your favorite songs by title or artist name
          </p>
        </div>

        {/* Search and Filters */}
        <div className="max-w-4xl mx-auto mb-12">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search Input */}
            <div className="relative flex-1">
              <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by song title or artist..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 h-12 text-lg bg-card border-border/50 focus:border-primary"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Artist Filter */}
            <div className="flex gap-4">
              <Select value={selectedArtist} onValueChange={setSelectedArtist}>
                <SelectTrigger className="w-full md:w-[200px] h-12 bg-card border-border/50">
                  <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                  <SelectValue placeholder="All Artists" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Artists</SelectItem>
                  {artists?.map((artist) => (
                    <SelectItem key={artist.id} value={artist.id}>
                      {artist.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  className="h-12 px-4"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="max-w-4xl mx-auto">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-card">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-5 w-1/2" />
                </div>
              ))}
            </div>
          ) : mergedSongs && mergedSongs.length > 0 ? (
            <>
              <p className="text-sm text-muted-foreground mb-4">
                Found {mergedSongs.length} {mergedSongs.length === 1 ? 'song' : 'songs'}
              </p>
              
              {/* Table Header */}
              <div className="grid grid-cols-2 gap-4 px-4 py-2 text-sm font-medium text-muted-foreground border-b border-border">
                <span>Artist</span>
                <span>Song</span>
              </div>
              
              {/* Results List */}
              <div className="divide-y divide-border/50">
                {mergedSongs.map((song) => (
                  <Link
                    key={song.id}
                    to={`/song/${song.id}`}
                    className="grid grid-cols-2 gap-4 px-4 py-3 hover:bg-muted/50 transition-colors rounded-lg"
                  >
                    <span className="text-muted-foreground truncate">
                      {song.artists.name}
                    </span>
                    <span className="font-medium truncate">
                      {song.title}
                    </span>
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-20">
              <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
                <Music className="w-10 h-10 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No songs found</h3>
              <p className="text-muted-foreground mb-6">
                {hasActiveFilters
                  ? "Can't find what you're looking for? Request it!"
                  : 'Start by searching for a song or artist'}
              </p>
              {hasActiveFilters && (
                <Button asChild>
                  <Link to="/request">Request a Song</Link>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

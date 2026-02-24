import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search as SearchIcon, SlidersHorizontal, X, Music, Play, Youtube, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { songUrl } from '@/lib/urlHelpers';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useTags } from '@/hooks/useTags';
import { useLanguages } from '@/hooks/useLanguages';

interface Song {
  id: string;
  title: string;
  cover_image_url: string | null;
  album: string | null;
  youtube_url: string | null;
  artists: {
    id: string;
    name: string;
    image_url: string | null;
  };
}

interface Artist {
  id: string;
  name: string;
}

const ITEMS_PER_PAGE = 10;

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Read state from URL params
  const searchQuery = searchParams.get('q') || '';
  const selectedArtist = searchParams.get('artist') || 'all';
  const selectedTag = searchParams.get('tag') || 'all';
  const selectedLanguage = searchParams.get('lang') || 'all';
  const currentPage = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  
  const [inputValue, setInputValue] = useState(searchQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);

  const { data: allTags = [] } = useTags();
  const { data: allLanguages = [] } = useLanguages();

  // Helper to update URL params
  const updateSearchParams = useCallback((updates: Record<string, string | null>) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '' || value === 'all' || (key === 'page' && value === '1')) {
        newParams.delete(key);
      } else {
        newParams.set(key, value);
      }
    });
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams]);

  // Debounce search input and sync to URL
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const isInitialMount = useRef(true);
  useEffect(() => {
    // On initial mount, set immediately without debounce to prevent empty flash
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(inputValue);
      if (inputValue !== searchQuery) {
        updateSearchParams({ q: inputValue, page: null });
      }
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [inputValue]);

  // Sync input value when URL changes externally (e.g., browser back/forward)
  const isUserTyping = useRef(false);
  useEffect(() => {
    if (!isUserTyping.current) {
      setInputValue(searchQuery);
    }
    isUserTyping.current = false;
  }, [searchQuery]);

  // Reset page when artist filter changes
  const handleArtistChange = (value: string) => {
    updateSearchParams({ artist: value, page: null });
  };

  const handleTagChange = (tagId: string) => {
    updateSearchParams({ tag: tagId, page: null });
  };

  const handleLanguageChange = (langId: string) => {
    updateSearchParams({ lang: langId, page: null });
  };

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

  // If tag filter is active, first get song IDs with that tag
  const { data: tagFilteredSongIds } = useQuery({
    queryKey: ['tag-filtered-songs', selectedTag],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('song_tags')
        .select('song_id')
        .eq('tag_id', selectedTag);
      if (error) throw error;
      return data.map(st => st.song_id);
    },
    enabled: selectedTag !== 'all',
  });

  // If language filter is active, get song IDs with that language
  const { data: langFilteredSongIds } = useQuery({
    queryKey: ['lang-filtered-songs', selectedLanguage],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('song_languages')
        .select('song_id')
        .eq('language_id', selectedLanguage);
      if (error) throw error;
      return data.map(sl => sl.song_id);
    },
    enabled: selectedLanguage !== 'all',
  });

  // Search songs with filters
  const { data: songs, isLoading } = useQuery({
    queryKey: ['search-songs', debouncedQuery, selectedArtist, selectedTag, tagFilteredSongIds, selectedLanguage, langFilteredSongIds],
    queryFn: async () => {
      // If tag filter active but no songs match, return empty
      if (selectedTag !== 'all' && tagFilteredSongIds && tagFilteredSongIds.length === 0) {
        return [];
      }
      if (selectedLanguage !== 'all' && langFilteredSongIds && langFilteredSongIds.length === 0) {
        return [];
      }

      let query = supabase
        .from('songs')
        .select(`
          id,
          title,
          cover_image_url,
          album,
          youtube_url,
          artists!inner (
            id,
            name,
            image_url
          )
        `);

      if (selectedArtist && selectedArtist !== 'all') {
        query = query.eq('artist_id', selectedArtist);
      }

      if (selectedTag !== 'all' && tagFilteredSongIds && tagFilteredSongIds.length > 0) {
        query = query.in('id', tagFilteredSongIds);
      }

      if (selectedLanguage !== 'all' && langFilteredSongIds && langFilteredSongIds.length > 0) {
        // Intersect with language filter
        query = query.in('id', langFilteredSongIds);
      }

      if (debouncedQuery.trim()) {
        query = query.ilike('title', `%${debouncedQuery}%`);
      }

      query = query.order('title');

      const { data, error } = await query;
      
      if (error) throw error;
      return data as Song[];
    },
    enabled: (selectedTag === 'all' || tagFilteredSongIds !== undefined) && (selectedLanguage === 'all' || langFilteredSongIds !== undefined),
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
          youtube_url,
          artists!inner (
            id,
            name,
            image_url
          )
        `)
        .ilike('artists.name', `%${debouncedQuery}%`)
        .order('title');
      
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

  // Pagination calculations
  const totalPages = Math.ceil(mergedSongs.length / ITEMS_PER_PAGE);
  const paginatedSongs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return mergedSongs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [mergedSongs, currentPage]);

  const goToPage = (page: number) => {
    const validPage = Math.max(1, Math.min(page, totalPages));
    updateSearchParams({ page: validPage.toString() });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearFilters = () => {
    setInputValue('');
    setSearchParams({}, { replace: true });
  };

  const activeFilterCount = [
    selectedArtist !== 'all' ? 1 : 0,
    selectedTag !== 'all' ? 1 : 0,
    selectedLanguage !== 'all' ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  const hasActiveFilters = searchQuery || activeFilterCount > 0;

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
            Search <span className="gradient-text">Lyrics</span>
          </h1>
          <p className="text-lg text-muted-foreground">
            Find your favorite songs by title or artist name
          </p>
        </div>

        {/* Search and Filters */}
        <div className="mb-8">
          <div className="flex flex-row gap-2 items-center">
            <div className="relative flex-1 min-w-0">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by song title or artist..."
                value={inputValue}
                onChange={(e) => { isUserTyping.current = true; setInputValue(e.target.value); }}
                className="pl-10 pr-9 h-10 text-sm bg-card border-border/50 focus:border-primary"
              />
              {inputValue && (
                <button
                  onClick={() => { setInputValue(''); updateSearchParams({ q: null, page: null }); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-10 gap-1.5 shrink-0 relative">
                  <SlidersHorizontal className="h-4 w-4" />
                  <span className="hidden sm:inline">Filters</span>
                  {activeFilterCount > 0 && (
                    <Badge className="h-5 w-5 p-0 flex items-center justify-center text-[10px] absolute -top-1.5 -right-1.5">
                      {activeFilterCount}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-4 space-y-4" align="end">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Filters</p>
                  {activeFilterCount > 0 && (
                    <button
                      onClick={clearFilters}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Artist</label>
                    <Select value={selectedArtist} onValueChange={handleArtistChange}>
                      <SelectTrigger className="h-9 text-xs bg-card border-border/50">
                        <SelectValue placeholder="All Artists" />
                      </SelectTrigger>
                      <SelectContent position="popper" sideOffset={4} className="max-h-[200px] z-[100]">
                        <SelectItem value="all">All Artists</SelectItem>
                        {artists?.map((artist) => (
                          <SelectItem key={artist.id} value={artist.id}>
                            {artist.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Tag</label>
                    <Select value={selectedTag} onValueChange={handleTagChange}>
                      <SelectTrigger className="h-9 text-xs bg-card border-border/50">
                        <SelectValue placeholder="All Tags" />
                      </SelectTrigger>
                      <SelectContent position="popper" sideOffset={4} className="max-h-[200px] z-[100]">
                        <SelectItem value="all">All Tags</SelectItem>
                        {allTags.map((tag) => (
                          <SelectItem key={tag.id} value={tag.id}>
                            {tag.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Language</label>
                    <Select value={selectedLanguage} onValueChange={handleLanguageChange}>
                      <SelectTrigger className="h-9 text-xs bg-card border-border/50">
                        <SelectValue placeholder="All Languages" />
                      </SelectTrigger>
                      <SelectContent position="popper" sideOffset={4} className="max-h-[200px] z-[100]">
                        <SelectItem value="all">All Languages</SelectItem>
                        {allLanguages.map((lang) => (
                          <SelectItem key={lang.id} value={lang.id}>
                            {lang.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* Active filter badges - always reserve space to prevent layout shift */}
          <div className="min-h-[28px] mt-3 flex flex-wrap gap-1.5 items-center">
            {selectedArtist !== 'all' && (
              <Badge variant="secondary" className="gap-1 text-xs">
                {artists?.find(a => a.id === selectedArtist)?.name}
                <button onClick={() => handleArtistChange('all')}><X className="h-3 w-3" /></button>
              </Badge>
            )}
            {selectedTag !== 'all' && (
              <Badge variant="secondary" className="gap-1 text-xs">
                {allTags.find(t => t.id === selectedTag)?.name}
                <button onClick={() => handleTagChange('all')}><X className="h-3 w-3" /></button>
              </Badge>
            )}
            {selectedLanguage !== 'all' && (
              <Badge variant="secondary" className="gap-1 text-xs">
                {allLanguages.find(l => l.id === selectedLanguage)?.name}
                <button onClick={() => handleLanguageChange('all')}><X className="h-3 w-3" /></button>
              </Badge>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="min-h-[600px]">
          {isLoading ? (
            <div className="space-y-2">
              {/* Results count skeleton */}
              <Skeleton className="h-4 w-32 mb-4" />
              
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-card/50 border border-transparent">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="flex-1 min-w-0 space-y-2">
                    <Skeleton className="h-5 w-2/5" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <Skeleton className="h-10 w-10 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : mergedSongs && mergedSongs.length > 0 ? (
            <>
              <p className="text-sm text-muted-foreground mb-4">
                Found {mergedSongs.length} {mergedSongs.length === 1 ? 'song' : 'songs'}
                {totalPages > 1 && ` • Page ${currentPage} of ${totalPages}`}
              </p>
              
              {/* Results List */}
              <div className="space-y-2">
                {paginatedSongs.map((song) => (
                  <Link
                    key={song.id}
                    to={songUrl(song.id, song.artists?.name || 'unknown', song.title)}
                    className="group flex items-center gap-4 p-4 rounded-xl bg-card/50 hover:bg-card border border-transparent hover:border-border/50 transition-all duration-200"
                  >
                    {/* Artist Avatar */}
                    <Avatar className="h-12 w-12 ring-2 ring-background shadow-md group-hover:ring-primary/20 transition-all">
                      <AvatarImage 
                        src={song.artists.image_url || undefined} 
                        alt={song.artists.name}
                        className="object-cover"
                      />
                      <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary font-semibold">
                        {song.artists.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>

                    {/* Song Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                        {song.title}
                      </h3>
                      <p className="text-sm text-muted-foreground truncate">
                        {song.artists.name}
                        {song.album && <span className="text-muted-foreground/60"> • {song.album}</span>}
                      </p>
                    </div>

                    {/* Indicators */}
                    <div className="flex items-center gap-2">
                      {song.youtube_url && (
                        <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center" title="Has video">
                          <Youtube className="h-4 w-4 text-red-500" />
                        </div>
                      )}
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play className="h-4 w-4 text-primary ml-0.5" fill="currentColor" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                      // Show first, last, current, and adjacent pages
                      const showPage = 
                        page === 1 || 
                        page === totalPages || 
                        Math.abs(page - currentPage) <= 1;
                      
                      const showEllipsis = 
                        (page === 2 && currentPage > 3) ||
                        (page === totalPages - 1 && currentPage < totalPages - 2);

                      if (showEllipsis && !showPage) {
                        return (
                          <span key={page} className="px-2 text-muted-foreground">
                            ...
                          </span>
                        );
                      }

                      if (!showPage) return null;

                      return (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          onClick={() => goToPage(page)}
                          className="w-9 h-9 p-0"
                        >
                          {page}
                        </Button>
                      );
                    })}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="gap-1"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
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

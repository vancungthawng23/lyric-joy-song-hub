
# Plan: Add URL Query Parameters to Search Page

## Overview
Update the Search page to sync search state with URL query parameters. This will make search results shareable via URL and enable browser back/forward navigation for search filters.

## URL Format
The search page will support these query parameters:
- `q` - Search query text
- `artist` - Artist ID filter
- `page` - Current page number

**Example URLs:**
- `/search` - Default state, no filters
- `/search?q=love` - Searching for "love"
- `/search?artist=abc123` - Filtered by specific artist
- `/search?q=love&artist=abc123&page=2` - Combined filters on page 2

## Implementation Steps

### 1. Replace useState with useSearchParams
Replace the current React state management with `useSearchParams` from react-router-dom to read and write URL parameters.

**Current approach:**
```tsx
const [searchQuery, setSearchQuery] = useState('');
const [selectedArtist, setSelectedArtist] = useState('all');
const [currentPage, setCurrentPage] = useState(1);
```

**New approach:**
```tsx
const [searchParams, setSearchParams] = useSearchParams();
const searchQuery = searchParams.get('q') || '';
const selectedArtist = searchParams.get('artist') || 'all';
const currentPage = parseInt(searchParams.get('page') || '1', 10);
```

### 2. Create URL Update Helper
Add a helper function to update URL parameters while preserving existing ones and removing empty values:

```tsx
const updateSearchParams = (updates: Record<string, string | null>) => {
  const newParams = new URLSearchParams(searchParams);
  Object.entries(updates).forEach(([key, value]) => {
    if (value === null || value === '' || value === 'all' || (key === 'page' && value === '1')) {
      newParams.delete(key);
    } else {
      newParams.set(key, value);
    }
  });
  setSearchParams(newParams, { replace: true });
};
```

### 3. Update Input Handlers
Modify all input handlers to update URL instead of local state:

- **Search input**: Update `q` param, reset `page` to 1
- **Artist filter**: Update `artist` param, reset `page` to 1
- **Pagination**: Update `page` param only
- **Clear filters**: Remove all params

### 4. Adjust Debounce Logic
Keep the debounce for the actual search query to avoid excessive URL updates while typing. The debounced value will trigger the data fetch, but we'll need to handle the input value separately for immediate feedback.

### 5. Clean URL Behavior
- Empty/default values are removed from URL (keeps URLs clean)
- Page 1 is not shown in URL (default)
- "all" artist filter is not shown in URL (default)

---

## Technical Details

### File to Modify
- `src/pages/Search.tsx`

### Key Changes Summary
1. Add `useSearchParams` import from react-router-dom
2. Replace `useState` calls with URL param reads
3. Create `updateSearchParams` helper function
4. Update `handleArtistChange` to use URL params
5. Update `goToPage` to use URL params
6. Update `clearFilters` to clear all URL params
7. Update search input `onChange` to use URL params with debounce
8. Adjust debounce logic to work with URL-based state

### Edge Cases Handled
- Invalid page numbers in URL default to page 1
- Invalid artist IDs show no results (existing behavior)
- Browser back/forward navigates through search history
- Direct URL access loads correct search state

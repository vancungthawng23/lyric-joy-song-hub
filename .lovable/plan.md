

## Make All Artists List Clickable for Song Management

Currently, clicking an artist in the "All Artists" list navigates to their public profile page (`/artist/:id`). This plan changes it so clicking an artist selects them in the Manage Songs page, loading their songs in the "Songs" panel for editing or adding new songs.

### Changes

**1. Update `AllArtistsList` component to accept a callback prop**
- File: `src/components/admin/AllArtistsList.tsx`
- Add an optional `onSelectArtist` prop: `(artist: { id: string; name: string; image_url: string | null }) => void`
- When the prop is provided, clicking an artist row calls the callback instead of navigating to `/artist/:id`
- Change the `<Link>` element to a `<button>` (or conditionally render) when used from ManageSongs
- Keep the existing behavior (linking to artist page) as the default when no callback is provided

**2. Pass the callback from ManageSongs page**
- File: `src/pages/ManageSongs.tsx`
- Pass `onSelectArtist={handleSelectArtist}` to the `<AllArtistsList />` component
- The existing `handleSelectArtist` function already sets `selectedArtist` and clears the search, which is exactly what's needed
- Also invalidate the `all-artists` queries when artists are added/deleted so the list stays in sync

### How It Will Work

1. Admin opens Manage Songs page
2. Scrolls down to "All Artists" list
3. Clicks on any artist (e.g., "Bil Sung")
4. The "Songs" panel on the right populates with that artist's songs
5. Admin can then edit existing songs or click "Add Song" to add new ones
6. The search bar at the top continues to work independently as before

### No Breaking Changes
- The existing search-based artist selection remains untouched
- If `AllArtistsList` is used elsewhere without the prop, it still navigates to the public artist page as before


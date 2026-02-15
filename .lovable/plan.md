

## Add Song Tags/Categories

Add a tagging system so songs can be categorized (e.g., "Love", "Worship", "Praise") with tags displayed on song cards and detail pages, filterable in search, and editable by admins.

### Database Changes

1. **Create a `tags` table** to store available tag names:
   - `id` (uuid, PK)
   - `name` (text, unique, not null)
   - `created_at` (timestamp)

2. **Create a `song_tags` junction table** for the many-to-many relationship:
   - `id` (uuid, PK)
   - `song_id` (uuid, FK to songs)
   - `tag_id` (uuid, FK to tags)
   - `created_at` (timestamp)
   - Unique constraint on (song_id, tag_id)

3. **RLS Policies**:
   - Both tables: public SELECT
   - `tags`: admin INSERT/UPDATE, super_admin DELETE
   - `song_tags`: admin INSERT/DELETE (to assign/remove tags from songs)

4. **Seed some initial tags**: "Love", "Worship", "Praise", "Gospel", "Hymn"

### Frontend Changes

1. **Song Detail Page (`src/pages/Song.tsx`)**
   - Fetch `song_tags` with joined `tags` in the song query
   - Display tags as colored badges below the title/metadata area

2. **LyricEditor (`src/components/song/LyricEditor.tsx`)**
   - Add a tag management section in the edit dialog
   - Show existing tags as removable badges
   - Add a combobox/select to pick from existing tags or create new ones
   - Save tag assignments on submit

3. **ManageSongs (`src/pages/ManageSongs.tsx`)**
   - Add a tag multi-select field to the "Add Song" form
   - Assign selected tags when creating a new song

4. **Search Page (`src/pages/Search.tsx`)**
   - Add a tag filter (multi-select or chips) alongside the existing artist filter
   - Filter songs by selected tag via the `song_tags` junction table
   - Display tag badges on each search result row

5. **SongCard (`src/components/cards/SongCard.tsx`)**
   - Accept and display tag badges on featured/recent song cards

### Technical Details

```text
tags              song_tags           songs
+----+------+     +--------+-------+  +----+-------+
| id | name |     | song_id| tag_id|  | id | title |
+----+------+     +--------+-------+  +----+-------+
```

- Tags will be queried via: `songs -> song_tags -> tags` join
- New tags can be created inline by admins when editing a song
- Tag badges will use the existing `Badge` component with the `secondary` variant
- Search tag filter will use URL params (e.g., `?tag=uuid`) for shareable filtered views


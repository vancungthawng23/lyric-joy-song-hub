

# Plan: Insert Test Data for Artists and Songs

## Problem
The database tables are empty - no artists, songs, or lyrics exist. The home page shows empty content because there's no data to display.

## Solution
Insert sample test data directly into the database with a proper migration.

## Implementation Steps

### 1. Create Test Artists
Insert 5 sample artists with names, bios, and placeholder images:
- The Beatles
- Taylor Swift
- Queen
- Ed Sheeran
- Adele

### 2. Create Test Songs
Insert 10-12 sample songs linked to the artists above, with some marked as featured:
- Songs with titles, albums, release years, and cover images
- Mix of featured and non-featured songs

### 3. Create Test Lyrics
Add sample lyrics content for each song so the song detail pages work correctly.

---

## Technical Details

```text
+------------------+     +------------------+     +------------------+
|     artists      |     |      songs       |     |      lyrics      |
+------------------+     +------------------+     +------------------+
| id (uuid)        |<----| artist_id (FK)   |<----| song_id (FK)     |
| name             |     | id (uuid)        |     | id (uuid)        |
| bio              |     | title            |     | content          |
| image_url        |     | album            |     | created_at       |
| created_at       |     | release_year     |     | updated_at       |
| updated_at       |     | is_featured      |     +------------------+
+------------------+     | cover_image_url  |
                         | created_at       |
                         | updated_at       |
                         +------------------+
```

### SQL Migration
A single SQL migration will:
1. Insert 5 artists with UUIDs generated using `gen_random_uuid()`
2. Insert songs referencing those artists, with some marked `is_featured = true`
3. Insert lyrics for each song with sample content

### Image URLs
Will use placeholder image URLs that work reliably (e.g., Unsplash or placeholder services).

---

## Expected Outcome
After this migration:
- Home page will display featured artists and songs
- Search page will return results when searching
- Song detail pages will show lyrics
- Artist pages will display their song catalogs


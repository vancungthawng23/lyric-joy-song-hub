/**
 * Convert a string to a URL-friendly slug.
 * e.g. "John Doe" → "john-doe"
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'unknown';
}

/**
 * Build the song page URL: /:artistSlug/:songSlug/:id
 */
export function songUrl(songId: string, artistName: string, songTitle: string): string {
  return `/${slugify(artistName)}/${slugify(songTitle)}/${songId}`;
}

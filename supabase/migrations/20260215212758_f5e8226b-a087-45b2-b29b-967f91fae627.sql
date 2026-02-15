
-- Add editable sponsor banner content fields to site_settings
ALTER TABLE public.site_settings
ADD COLUMN banner_title text NOT NULL DEFAULT 'Welcome to LyricVerse!',
ADD COLUMN banner_description text NOT NULL DEFAULT 'Your ultimate destination for song lyrics. Discover, search, and enjoy lyrics from your favorite artists.',
ADD COLUMN banner_sponsor_label text NOT NULL DEFAULT 'Proudly sponsored by',
ADD COLUMN banner_cta_text text NOT NULL DEFAULT 'Start Exploring',
ADD COLUMN banner_dismiss_text text NOT NULL DEFAULT 'Maybe Later';

-- Add category and language fields to song_requests
ALTER TABLE public.song_requests
ADD COLUMN requested_category text,
ADD COLUMN requested_language text;

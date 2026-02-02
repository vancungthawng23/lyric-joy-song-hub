-- Add youtube_url column to songs table
ALTER TABLE public.songs
ADD COLUMN youtube_url text;
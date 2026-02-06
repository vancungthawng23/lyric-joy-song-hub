-- Add view_count column to songs table
ALTER TABLE public.songs ADD COLUMN view_count integer NOT NULL DEFAULT 0;

-- Create function to increment view count
CREATE OR REPLACE FUNCTION public.increment_song_view_count(song_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE public.songs SET view_count = view_count + 1 WHERE id = song_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant execute permission to anonymous and authenticated users
GRANT EXECUTE ON FUNCTION public.increment_song_view_count(uuid) TO anon, authenticated;
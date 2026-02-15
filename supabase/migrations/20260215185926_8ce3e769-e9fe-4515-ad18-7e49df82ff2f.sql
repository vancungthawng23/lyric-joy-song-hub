
-- Create tags table
CREATE TABLE public.tags (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create song_tags junction table
CREATE TABLE public.song_tags (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  song_id UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(song_id, tag_id)
);

-- Enable RLS
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.song_tags ENABLE ROW LEVEL SECURITY;

-- Tags RLS policies
CREATE POLICY "Tags are viewable by everyone" ON public.tags FOR SELECT USING (true);
CREATE POLICY "Admins can insert tags" ON public.tags FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update tags" ON public.tags FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Super admins can delete tags" ON public.tags FOR DELETE USING (is_super_admin(auth.uid()));

-- Song_tags RLS policies
CREATE POLICY "Song tags are viewable by everyone" ON public.song_tags FOR SELECT USING (true);
CREATE POLICY "Admins can assign tags" ON public.song_tags FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can remove tags" ON public.song_tags FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- Seed initial tags
INSERT INTO public.tags (name) VALUES ('Love'), ('Worship'), ('Praise'), ('Gospel'), ('Hymn');

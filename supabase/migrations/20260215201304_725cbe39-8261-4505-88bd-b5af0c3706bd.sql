
-- Create languages table
CREATE TABLE public.languages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create song_languages junction table
CREATE TABLE public.song_languages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  song_id UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(song_id, language_id)
);

-- Enable RLS
ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.song_languages ENABLE ROW LEVEL SECURITY;

-- Languages RLS
CREATE POLICY "Languages are viewable by everyone" ON public.languages FOR SELECT USING (true);
CREATE POLICY "Admins can insert languages" ON public.languages FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update languages" ON public.languages FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Super admins can delete languages" ON public.languages FOR DELETE USING (is_super_admin(auth.uid()));

-- Song languages RLS
CREATE POLICY "Song languages are viewable by everyone" ON public.song_languages FOR SELECT USING (true);
CREATE POLICY "Admins can assign languages" ON public.song_languages FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can remove languages" ON public.song_languages FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- Seed initial languages
INSERT INTO public.languages (name) VALUES ('English'), ('Chin (Hakha)'), ('Chin (Falam)'), ('Chin (Mizo)'), ('Burmese');

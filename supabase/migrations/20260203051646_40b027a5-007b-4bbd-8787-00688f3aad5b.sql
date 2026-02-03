-- Create storage bucket for artist images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('artist-images', 'artist-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public read access to artist images
CREATE POLICY "Artist images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'artist-images');

-- Allow admins to upload artist images
CREATE POLICY "Admins can upload artist images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'artist-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Allow admins to update artist images
CREATE POLICY "Admins can update artist images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'artist-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Allow admins to delete artist images
CREATE POLICY "Admins can delete artist images"
ON storage.objects FOR DELETE
USING (bucket_id = 'artist-images' AND has_role(auth.uid(), 'admin'::app_role));
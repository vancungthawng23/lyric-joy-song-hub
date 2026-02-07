-- Create sponsor-images storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('sponsor-images', 'sponsor-images', true);

-- Allow public read access
CREATE POLICY "Sponsor images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'sponsor-images');

-- Allow admins to upload sponsor images
CREATE POLICY "Admins can upload sponsor images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'sponsor-images'
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Allow admins to update sponsor images
CREATE POLICY "Admins can update sponsor images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'sponsor-images'
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Allow admins to delete sponsor images
CREATE POLICY "Admins can delete sponsor images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'sponsor-images'
  AND has_role(auth.uid(), 'admin'::app_role)
);
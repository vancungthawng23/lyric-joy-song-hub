-- Create storage bucket for site assets
INSERT INTO storage.buckets (id, name, public) VALUES ('site-assets', 'site-assets', true);

-- Allow anyone to view site assets
CREATE POLICY "Site assets are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'site-assets');

-- Only admins can upload/update/delete site assets
CREATE POLICY "Admins can manage site assets" 
ON storage.objects 
FOR ALL 
USING (bucket_id = 'site-assets' AND has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (bucket_id = 'site-assets' AND has_role(auth.uid(), 'admin'::app_role));
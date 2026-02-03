-- Add logo_shape column to site_settings
ALTER TABLE public.site_settings 
ADD COLUMN logo_shape TEXT NOT NULL DEFAULT 'rounded';
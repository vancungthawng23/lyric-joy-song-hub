-- Create table to store user login locations
CREATE TABLE public.user_logins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  country TEXT,
  country_code TEXT,
  region TEXT,
  city TEXT,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_user_logins_created_at ON public.user_logins(created_at DESC);
CREATE INDEX idx_user_logins_country ON public.user_logins(country);
CREATE INDEX idx_user_logins_region ON public.user_logins(region);

-- Enable RLS
ALTER TABLE public.user_logins ENABLE ROW LEVEL SECURITY;

-- Admins can view all login data
CREATE POLICY "Admins can view all logins"
ON public.user_logins
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Allow inserts from authenticated users (for their own logins)
CREATE POLICY "Users can insert their own logins"
ON public.user_logins
FOR INSERT
WITH CHECK (auth.uid() = user_id);
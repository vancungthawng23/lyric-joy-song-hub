-- Fix permissive RLS policies for donations table
-- Drop the overly permissive policies
DROP POLICY IF EXISTS "Anyone can create donations" ON public.donations;
DROP POLICY IF EXISTS "System can update donation status" ON public.donations;

-- Create proper policies for donations
-- Allow authenticated users to create their own donations
CREATE POLICY "Authenticated users can create donations"
ON public.donations FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL AND (user_id IS NULL OR auth.uid() = user_id));

-- Allow unauthenticated donations (user_id will be null) via edge function only
-- The edge function uses service role key, so this is handled server-side

-- Fix the update_updated_at_column function with proper search_path
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
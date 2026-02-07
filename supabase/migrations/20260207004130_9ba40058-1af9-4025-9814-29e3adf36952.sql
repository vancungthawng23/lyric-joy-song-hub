-- Update has_role so super_admin inherits all admin privileges
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND (
        role = _role
        OR (role = 'super_admin' AND _role = 'admin')
      )
  )
$$;

-- Create a helper to check specifically for super_admin
CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'super_admin'
  )
$$;

-- Restrict DELETE on artists to super_admin only
DROP POLICY IF EXISTS "Admins can manage artists" ON public.artists;
CREATE POLICY "Admins can insert artists" ON public.artists FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update artists" ON public.artists FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Super admins can delete artists" ON public.artists FOR DELETE USING (is_super_admin(auth.uid()));

-- Restrict DELETE on songs to super_admin only
DROP POLICY IF EXISTS "Admins can manage songs" ON public.songs;
CREATE POLICY "Admins can insert songs" ON public.songs FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update songs" ON public.songs FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Super admins can delete songs" ON public.songs FOR DELETE USING (is_super_admin(auth.uid()));

-- Restrict DELETE on lyrics to super_admin only
DROP POLICY IF EXISTS "Admins can manage lyrics" ON public.lyrics;
CREATE POLICY "Admins can insert lyrics" ON public.lyrics FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update lyrics" ON public.lyrics FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Super admins can delete lyrics" ON public.lyrics FOR DELETE USING (is_super_admin(auth.uid()));

-- Restrict DELETE on sponsors to super_admin only
DROP POLICY IF EXISTS "Admins can manage sponsors" ON public.sponsors;
CREATE POLICY "Admins can insert sponsors" ON public.sponsors FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update sponsors" ON public.sponsors FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Super admins can delete sponsors" ON public.sponsors FOR DELETE USING (is_super_admin(auth.uid()));

-- Only super_admin can manage user_roles (add/remove admins)
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
CREATE POLICY "Super admins can manage roles" ON public.user_roles FOR ALL USING (is_super_admin(auth.uid()));

-- Restrict DELETE on contact_submissions to super_admin
DROP POLICY IF EXISTS "Admins can delete contact submissions" ON public.contact_submissions;
CREATE POLICY "Super admins can delete contact submissions" ON public.contact_submissions FOR DELETE USING (is_super_admin(auth.uid()));

-- Restrict DELETE on song_requests to super_admin (admin delete policy)
DROP POLICY IF EXISTS "Admins can delete requests" ON public.song_requests;
CREATE POLICY "Super admins can delete requests" ON public.song_requests FOR DELETE USING (is_super_admin(auth.uid()));
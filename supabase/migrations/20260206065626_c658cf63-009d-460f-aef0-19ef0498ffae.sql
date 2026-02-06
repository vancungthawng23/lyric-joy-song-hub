-- Allow admins to delete any song request
CREATE POLICY "Admins can delete requests"
ON public.song_requests FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));
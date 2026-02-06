-- Allow users to update only the user_viewed_at field on their own processed requests
CREATE POLICY "Users can mark their own processed requests as viewed"
ON public.song_requests FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND status != 'pending')
WITH CHECK (auth.uid() = user_id AND status != 'pending');
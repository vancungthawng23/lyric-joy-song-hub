-- Add column to track when user viewed their processed request
ALTER TABLE public.song_requests
ADD COLUMN user_viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Allow users to delete their own processed (non-pending) requests
CREATE POLICY "Users can delete their own processed requests"
ON public.song_requests FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND status != 'pending');
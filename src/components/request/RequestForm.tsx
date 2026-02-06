import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Music, Send, Loader2 } from 'lucide-react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth';
import { useQueryClient } from '@tanstack/react-query';

const requestSchema = z.object({
  artistName: z.string().trim().min(1, 'Artist name is required').max(200, 'Artist name is too long'),
  songTitle: z.string().trim().min(1, 'Song title is required').max(200, 'Song title is too long'),
  youtubeLink: z.string().trim().url('Please enter a valid URL').optional().or(z.literal('')),
  lyrics: z.string().trim().max(5000, 'Lyrics are too long').optional(),
});

type RequestFormData = z.infer<typeof requestSchema>;

interface RequestFormProps {
  compact?: boolean;
  onSuccess?: () => void;
}

export function RequestForm({ compact = false, onSuccess }: RequestFormProps) {
  const navigate = useNavigate();
  const { user, signInWithGoogle } = useAuth();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<RequestFormData>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      artistName: '',
      songTitle: '',
      youtubeLink: '',
      lyrics: '',
    },
  });

  const onSubmit = async (data: RequestFormData) => {
    if (!user) {
      toast.error('Please sign in to submit a request');
      return;
    }

    setIsSubmitting(true);

    try {
      const additionalInfo = [
        data.youtubeLink ? `YouTube: ${data.youtubeLink}` : '',
        data.lyrics ? `Lyrics:\n${data.lyrics}` : '',
      ].filter(Boolean).join('\n\n') || null;

      const { error } = await supabase
        .from('song_requests')
        .insert({
          user_id: user.id,
          artist_name: data.artistName,
          song_title: data.songTitle,
          additional_info: additionalInfo,
        });

      if (error) throw error;

      toast.success('Request submitted successfully!');
      form.reset();
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['my-pending-requests'] });
      queryClient.invalidateQueries({ queryKey: ['pending-requests-count'] });
      
      if (onSuccess) {
        onSuccess();
      } else {
        navigate('/my-requests');
      }
    } catch (error: any) {
      console.error('Error submitting request:', error);
      toast.error(error.message || 'Failed to submit request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-6">
          <Music className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-2xl font-display font-bold mb-4">Sign In Required</h2>
        <p className="text-muted-foreground mb-6">
          Please sign in with your Google account to submit song requests.
        </p>
        <Button onClick={signInWithGoogle} size="lg" className="glow-effect">
          Sign in with Google
        </Button>
      </div>
    );
  }

  return (
    <div className={compact ? '' : 'max-w-xl mx-auto'}>
      {!compact && (
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-6">
            <Music className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-display font-bold mb-4">
            Request a <span className="gradient-text">Song</span>
          </h1>
          <p className="text-lg text-muted-foreground">
            Can't find the lyrics you're looking for? Submit a request and our team will add it to the collection.
          </p>
        </div>
      )}

      <Card className="border-border/50 bg-card/50 backdrop-blur">
        <CardHeader className={compact ? 'pb-4' : ''}>
          <CardTitle className={compact ? 'text-lg font-display' : 'text-xl font-display'}>
            {compact ? 'Request a Song' : 'Song Request Form'}
          </CardTitle>
          <CardDescription>
            Fill out the details below. All requests are reviewed by our admin team.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="artistName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Artist Name *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Taylor Swift"
                        {...field}
                        className="bg-secondary/50 border-border/50"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="songTitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Song Title *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Anti-Hero"
                        {...field}
                        className="bg-secondary/50 border-border/50"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="youtubeLink"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>YouTube Link</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., https://youtube.com/watch?v=..."
                        {...field}
                        className="bg-secondary/50 border-border/50"
                      />
                    </FormControl>
                    <FormDescription>
                      Optional: A link to the song on YouTube helps us find the correct version.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="lyrics"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lyrics (if you have them)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Paste the lyrics here if you have them..."
                        className="bg-secondary/50 border-border/50 min-h-[120px]"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Optional: If you already have the lyrics, paste them here to speed up the process.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 glow-effect"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-5 w-5" />
                    Submit Request
                  </>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

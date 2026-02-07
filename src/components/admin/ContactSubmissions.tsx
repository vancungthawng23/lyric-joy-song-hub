import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Mail, MailOpen, Trash2, Clock, CheckCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

interface ContactSubmission {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export function ContactSubmissions() {
  const { isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();

  const { data: submissions, isLoading } = useQuery({
    queryKey: ['contact-submissions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('contact_submissions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as ContactSubmission[];
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from('contact_submissions')
        .update({ status })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contact-submissions'] });
      toast.success('Status updated');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update status');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('contact_submissions')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contact-submissions'] });
      toast.success('Submission deleted');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete submission');
    },
  });

  const unreadSubmissions = submissions?.filter((s) => s.status === 'unread') || [];
  const readSubmissions = submissions?.filter((s) => s.status === 'read') || [];

  const SubmissionCard = ({ submission }: { submission: ContactSubmission }) => (
    <Card className="border-border/50 bg-card/50">
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <h3 className="font-semibold truncate">{submission.subject}</h3>
                <Badge
                  variant={submission.status === 'unread' ? 'default' : 'secondary'}
                  className="shrink-0"
                >
                  {submission.status === 'unread' ? (
                    <>
                      <Mail className="mr-1 h-3 w-3" />
                      Unread
                    </>
                  ) : (
                    <>
                      <MailOpen className="mr-1 h-3 w-3" />
                      Read
                    </>
                  )}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                From: <span className="font-medium text-foreground">{submission.first_name} {submission.last_name}</span>{' '}
                <a href={`mailto:${submission.email}`} className="text-primary hover:underline">
                  ({submission.email})
                </a>
                {submission.phone_number && (
                  <span className="ml-2">📞 {submission.phone_number}</span>
                )}
              </p>
            </div>
            <span className="text-xs text-muted-foreground shrink-0">
              {formatDistanceToNow(new Date(submission.created_at), { addSuffix: true })}
            </span>
          </div>

          <div className="p-4 rounded-lg bg-muted/50 whitespace-pre-wrap text-sm">
            {submission.message}
          </div>

          <div className="flex flex-wrap gap-2">
            {submission.status === 'unread' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateStatusMutation.mutate({ id: submission.id, status: 'read' })}
                disabled={updateStatusMutation.isPending}
              >
                <CheckCircle className="mr-2 h-4 w-4" />
                Mark as Read
              </Button>
            )}
            {submission.status === 'read' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateStatusMutation.mutate({ id: submission.id, status: 'unread' })}
                disabled={updateStatusMutation.isPending}
              >
                <Mail className="mr-2 h-4 w-4" />
                Mark as Unread
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              asChild
            >
              <a href={`mailto:${submission.email}?subject=Re: ${encodeURIComponent(submission.subject)}`}>
                <Mail className="mr-2 h-4 w-4" />
                Reply via Email
              </a>
            </Button>
            {isSuperAdmin && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this submission?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. The submission will be permanently deleted.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => deleteMutation.mutate(submission.id)}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-40 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <Tabs defaultValue="unread" className="w-full">
      <TabsList className="mb-6">
        <TabsTrigger value="unread" className="flex items-center gap-2">
          <Mail className="h-4 w-4" />
          Unread ({unreadSubmissions.length})
        </TabsTrigger>
        <TabsTrigger value="read" className="flex items-center gap-2">
          <MailOpen className="h-4 w-4" />
          Read ({readSubmissions.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="unread">
        {unreadSubmissions.length > 0 ? (
          <div className="space-y-4">
            {unreadSubmissions.map((submission) => (
              <SubmissionCard key={submission.id} submission={submission} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <CheckCircle className="w-12 h-12 text-success mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">All caught up!</h3>
            <p className="text-muted-foreground">No unread messages</p>
          </div>
        )}
      </TabsContent>

      <TabsContent value="read">
        {readSubmissions.length > 0 ? (
          <div className="space-y-4">
            {readSubmissions.map((submission) => (
              <SubmissionCard key={submission.id} submission={submission} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <MailOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No read messages yet</p>
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}

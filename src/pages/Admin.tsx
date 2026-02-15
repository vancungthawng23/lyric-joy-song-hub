import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, Clock, CheckCircle, XCircle, LayoutDashboard, FileText, Plus, Youtube, Music, Megaphone, Settings, Mail, Trash2, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth';
import { Navigate } from 'react-router-dom';
import { DashboardStats } from '@/components/admin/DashboardStats';
import { VisitorChart } from '@/components/admin/VisitorChart';
import { TopPagesChart } from '@/components/admin/TopPagesChart';
import { RecentActivity } from '@/components/admin/RecentActivity';
import { SponsorManagement } from '@/components/admin/SponsorManagement';
import { SiteSettings } from '@/components/admin/SiteSettings';
import { UserLocationsChart } from '@/components/admin/UserLocationsChart';
import { ContactSubmissions } from '@/components/admin/ContactSubmissions';
import { AdminManagement } from '@/components/admin/AdminManagement';
import { TagManagement } from '@/components/admin/TagManagement';
import { LanguageManagement } from '@/components/admin/LanguageManagement';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
interface SongRequest {
  id: string;
  user_id: string;
  artist_name: string;
  song_title: string;
  additional_info: string | null;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes: string | null;
  created_at: string;
}

const statusConfig = {
  pending: { label: 'Pending', icon: Clock, color: 'bg-warning/20 text-warning' },
  approved: { label: 'Approved', icon: CheckCircle, color: 'bg-success/20 text-success' },
  rejected: { label: 'Rejected', icon: XCircle, color: 'bg-destructive/20 text-destructive' },
};

export default function Admin() {
  const { user, isAdmin, isSuperAdmin, loading } = useAuth();
  const queryClient = useQueryClient();
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [directLyrics, setDirectLyrics] = useState<Record<string, string>>({});
  const [directYoutubeUrls, setDirectYoutubeUrls] = useState<Record<string, string>>({});
  const [showLyricsInput, setShowLyricsInput] = useState<Record<string, boolean>>({});
  const [deleteRequestId, setDeleteRequestId] = useState<string | null>(null);
  // Fetch requests
  const { data: requests, isLoading } = useQuery({
    queryKey: ['admin-requests'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('song_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as SongRequest[];
    },
    enabled: isAdmin,
  });

  // Helper function to parse additional_info for YouTube URL and lyrics
  const parseAdditionalInfo = (additionalInfo: string | null) => {
    if (!additionalInfo) return { youtubeUrl: null, lyrics: null };
    
    let youtubeUrl: string | null = null;
    let lyrics: string | null = null;
    
    // Extract YouTube URL
    const youtubeMatch = additionalInfo.match(/YouTube:\s*(https?:\/\/[^\s\n]+)/i);
    if (youtubeMatch) {
      youtubeUrl = youtubeMatch[1];
    }
    
    // Extract lyrics (everything after "Lyrics:" label)
    const lyricsMatch = additionalInfo.match(/Lyrics:\s*([\s\S]+)/i);
    if (lyricsMatch) {
      lyrics = lyricsMatch[1].trim();
    }
    
    return { youtubeUrl, lyrics };
  };

  // Update request mutation - now creates artist/song/lyrics on approval
  const updateRequestMutation = useMutation({
    mutationFn: async ({ 
      id, 
      status, 
      notes,
      artistName,
      songTitle,
      additionalInfo
    }: { 
      id: string; 
      status: 'approved' | 'rejected'; 
      notes?: string;
      artistName?: string;
      songTitle?: string;
      additionalInfo?: string | null;
    }) => {
      // If approving, create artist/song/lyrics
      if (status === 'approved' && artistName && songTitle) {
        const { youtubeUrl, lyrics } = parseAdditionalInfo(additionalInfo || null);
        
        // Check if artist exists or create one
        let { data: existingArtist } = await supabase
          .from('artists')
          .select('id')
          .ilike('name', artistName)
          .single();

        let artistId: string;

        if (existingArtist) {
          artistId = existingArtist.id;
        } else {
          // Create new artist
          const { data: newArtist, error: artistError } = await supabase
            .from('artists')
            .insert({ name: artistName })
            .select('id')
            .single();

          if (artistError) throw artistError;
          artistId = newArtist.id;
        }

        // Create song
        const { data: song, error: songError } = await supabase
          .from('songs')
          .insert({ 
            title: songTitle, 
            artist_id: artistId,
            youtube_url: youtubeUrl
          })
          .select('id')
          .single();

        if (songError) throw songError;

        // Add lyrics if available
        if (lyrics) {
          const { error: lyricsError } = await supabase
            .from('lyrics')
            .insert({ song_id: song.id, content: lyrics });

          if (lyricsError) throw lyricsError;
        }
      }

      // Update request status
      const { error } = await supabase
        .from('song_requests')
        .update({
          status,
          admin_notes: notes || null,
          reviewed_by: user?.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-requests'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      if (variables.status === 'approved') {
        toast.success('Request approved and song added to library!');
      } else {
        toast.success('Request rejected');
      }
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update request');
    },
  });

  // Add lyrics with new song mutation
  const addLyricsMutation = useMutation({
    mutationFn: async ({ 
      requestId, 
      artistName, 
      songTitle, 
      lyrics,
      youtubeUrl,
      notes 
    }: { 
      requestId: string; 
      artistName: string; 
      songTitle: string; 
      lyrics: string;
      youtubeUrl?: string;
      notes?: string;
    }) => {
      // First, check if artist exists or create one
      let { data: existingArtist } = await supabase
        .from('artists')
        .select('id')
        .ilike('name', artistName)
        .single();

      let artistId: string;

      if (existingArtist) {
        artistId = existingArtist.id;
      } else {
        // Create new artist
        const { data: newArtist, error: artistError } = await supabase
          .from('artists')
          .insert({ name: artistName })
          .select('id')
          .single();

        if (artistError) throw artistError;
        artistId = newArtist.id;
      }

      // Create song with optional youtube_url
      const { data: song, error: songError } = await supabase
        .from('songs')
        .insert({ 
          title: songTitle, 
          artist_id: artistId,
          youtube_url: youtubeUrl || null
        })
        .select('id')
        .single();

      if (songError) throw songError;

      // Add lyrics
      const { error: lyricsError } = await supabase
        .from('lyrics')
        .insert({ song_id: song.id, content: lyrics });

      if (lyricsError) throw lyricsError;

      // Approve the request
      const { error: requestError } = await supabase
        .from('song_requests')
        .update({
          status: 'approved',
          admin_notes: notes || 'Lyrics added directly',
          reviewed_by: user?.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (requestError) throw requestError;

      return song.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-requests'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Song and lyrics added successfully!');
      setDirectLyrics({});
      setDirectYoutubeUrls({});
      setShowLyricsInput({});
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to add lyrics');
    },
  });

  // Delete processed request mutation
  const deleteRequestMutation = useMutation({
    mutationFn: async (requestId: string) => {
      const { error } = await supabase
        .from('song_requests')
        .delete()
        .eq('id', requestId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-requests'] });
      toast.success('Request deleted');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete request');
    },
  });

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <Skeleton className="h-12 w-64 mb-8" />
          <div className="grid md:grid-cols-4 gap-4 mb-8">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  const pendingRequests = requests?.filter((r) => r.status === 'pending') || [];
  const processedRequests = requests?.filter((r) => r.status !== 'pending') || [];

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 sm:py-12 overflow-x-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 sm:mb-8">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-display font-bold truncate">Admin Dashboard</h1>
            <p className="text-sm sm:text-base text-muted-foreground">Overview and management</p>
          </div>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <TabsList className="w-full sm:w-auto overflow-x-auto">
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden xs:inline">Overview</span>
                <span className="xs:hidden">Stats</span>
              </TabsTrigger>
              <TabsTrigger value="requests" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <span className="hidden xs:inline">Requests ({pendingRequests.length})</span>
                <span className="xs:hidden">{pendingRequests.length}</span>
              </TabsTrigger>
              <TabsTrigger value="sponsors" className="flex items-center gap-2">
                <Megaphone className="h-4 w-4" />
                <span className="hidden xs:inline">Sponsors</span>
              </TabsTrigger>
              <TabsTrigger value="messages" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                <span className="hidden xs:inline">Messages</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                <span className="hidden xs:inline">Settings</span>
              </TabsTrigger>
              {isSuperAdmin && (
                <TabsTrigger value="admins" className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <span className="hidden xs:inline">Admins</span>
                </TabsTrigger>
              )}
            </TabsList>
            <Button asChild variant="outline" className="gap-2 w-full sm:w-auto">
              <Link to="/admin/songs">
                <Music className="h-4 w-4" />
                Manage Songs
              </Link>
            </Button>
          </div>

          <TabsContent value="overview" className="space-y-6">
            {/* Stats Grid */}
            <DashboardStats />

            {/* Charts Row */}
            <div className="grid lg:grid-cols-2 gap-6">
              <VisitorChart />
              <TopPagesChart />
            </div>

            {/* User Login Locations */}
            <UserLocationsChart />

            {/* Recent Activity */}
            <RecentActivity />
          </TabsContent>

          <TabsContent value="requests">
            {/* Requests Sub-Tabs */}
            <Tabs defaultValue="pending" className="w-full">
              <TabsList className="mb-6">
                <TabsTrigger value="pending" className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Pending ({pendingRequests.length})
                </TabsTrigger>
                <TabsTrigger value="processed" className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  Processed ({processedRequests.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="pending">
                {isLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-40 w-full rounded-lg" />
                    ))}
                  </div>
                ) : pendingRequests.length > 0 ? (
                  <div className="space-y-4">
                    {pendingRequests.map((request) => (
                      <Card key={request.id} className="border-border/50 bg-card/50">
                        <CardContent className="p-4 sm:p-6">
                          <div className="flex flex-col gap-4 sm:gap-6">
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-2">
                                <h3 className="font-semibold text-base sm:text-lg break-words">{request.song_title}</h3>
                                <Badge className={statusConfig[request.status].color}>
                                  {statusConfig[request.status].label}
                                </Badge>
                              </div>
                              <p className="text-muted-foreground mb-2 break-words">{request.artist_name}</p>
                              {request.additional_info && (
                                <p className="text-sm text-muted-foreground/70 mb-4 whitespace-pre-wrap break-words">
                                  {request.additional_info}
                                </p>
                              )}
                              <p className="text-xs text-muted-foreground">
                                Submitted: {new Date(request.created_at).toLocaleString()}
                              </p>
                            </div>
                            <div className="w-full space-y-4">
                              <Textarea
                                placeholder="Admin notes (optional)"
                                value={adminNotes[request.id] || ''}
                                onChange={(e) =>
                                  setAdminNotes((prev) => ({
                                    ...prev,
                                    [request.id]: e.target.value,
                                  }))
                                }
                                className="bg-secondary/50 border-border/50"
                              />
                              
                              {/* Direct Lyrics Input Toggle */}
                              <div className="space-y-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    setShowLyricsInput((prev) => ({
                                      ...prev,
                                      [request.id]: !prev[request.id],
                                    }))
                                  }
                                  className="w-full gap-2"
                                >
                                  <Plus className="h-4 w-4" />
                                  {showLyricsInput[request.id] ? 'Hide Lyrics Input' : 'Add Lyrics Directly'}
                                </Button>
                                
                                {showLyricsInput[request.id] && (
                                  <div className="space-y-3 p-4 rounded-lg bg-secondary/30 border border-border/50">
                                    <div className="space-y-2">
                                      <Label htmlFor={`youtube-${request.id}`} className="text-sm font-medium flex items-center gap-2">
                                        <Youtube className="h-4 w-4 text-red-500" />
                                        YouTube URL (optional)
                                      </Label>
                                      <Input
                                        id={`youtube-${request.id}`}
                                        placeholder="https://www.youtube.com/watch?v=..."
                                        value={directYoutubeUrls[request.id] || ''}
                                        onChange={(e) =>
                                          setDirectYoutubeUrls((prev) => ({
                                            ...prev,
                                            [request.id]: e.target.value,
                                          }))
                                        }
                                        className="bg-background/50 font-mono text-sm"
                                      />
                                    </div>
                                    <div className="space-y-2">
                                      <Label htmlFor={`lyrics-${request.id}`} className="text-sm font-medium">
                                        Lyrics Content
                                      </Label>
                                      <Textarea
                                        id={`lyrics-${request.id}`}
                                        placeholder="Enter the full lyrics here..."
                                        value={directLyrics[request.id] || ''}
                                        onChange={(e) =>
                                          setDirectLyrics((prev) => ({
                                            ...prev,
                                            [request.id]: e.target.value,
                                          }))
                                        }
                                        className="min-h-[200px] bg-background/50"
                                      />
                                    </div>
                                    <Button
                                      onClick={() =>
                                        addLyricsMutation.mutate({
                                          requestId: request.id,
                                          artistName: request.artist_name,
                                          songTitle: request.song_title,
                                          lyrics: directLyrics[request.id] || '',
                                          youtubeUrl: directYoutubeUrls[request.id],
                                          notes: adminNotes[request.id],
                                        })
                                      }
                                      className="w-full"
                                      disabled={addLyricsMutation.isPending || !directLyrics[request.id]?.trim()}
                                    >
                                      <CheckCircle className="mr-2 h-4 w-4" />
                                      {addLyricsMutation.isPending ? 'Adding...' : 'Add Song & Approve Request'}
                                    </Button>
                                  </div>
                                )}
                              </div>
                              
                              <div className="flex gap-2">
                                <Button
                                  onClick={() =>
                                    updateRequestMutation.mutate({
                                      id: request.id,
                                      status: 'approved',
                                      notes: adminNotes[request.id],
                                      artistName: request.artist_name,
                                      songTitle: request.song_title,
                                      additionalInfo: request.additional_info,
                                    })
                                  }
                                  className="flex-1"
                                  disabled={updateRequestMutation.isPending}
                                >
                                  <CheckCircle className="mr-2 h-4 w-4" />
                                  Approve
                                </Button>
                                <Button
                                  variant="destructive"
                                  onClick={() =>
                                    updateRequestMutation.mutate({
                                      id: request.id,
                                      status: 'rejected',
                                      notes: adminNotes[request.id],
                                    })
                                  }
                                  className="flex-1"
                                  disabled={updateRequestMutation.isPending}
                                >
                                  <XCircle className="mr-2 h-4 w-4" />
                                  Reject
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <CheckCircle className="w-12 h-12 text-success mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">All caught up!</h3>
                    <p className="text-muted-foreground">No pending requests to review</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="processed">
                {processedRequests.length > 0 ? (
                  <div className="space-y-4">
                    {processedRequests.map((request) => {
                      const config = statusConfig[request.status];
                      const StatusIcon = config.icon;

                      return (
                        <Card key={request.id} className="border-border/50 bg-card/50">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-2">
                                  <h3 className="font-semibold">{request.song_title}</h3>
                                  <Badge className={config.color}>
                                    <StatusIcon className="mr-1 h-3 w-3" />
                                    {config.label}
                                  </Badge>
                                </div>
                                <p className="text-muted-foreground text-sm">{request.artist_name}</p>
                                {request.admin_notes && (
                                  <p className="text-sm mt-2 p-2 rounded bg-muted/50">
                                    <span className="font-medium">Note:</span> {request.admin_notes}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-xs text-muted-foreground">
                                  {new Date(request.created_at).toLocaleDateString()}
                                </span>
                                {isSuperAdmin && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                    onClick={() => setDeleteRequestId(request.id)}
                                    disabled={deleteRequestMutation.isPending}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No processed requests yet</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </TabsContent>

          <TabsContent value="sponsors">
            <SponsorManagement />
          </TabsContent>

          <TabsContent value="messages">
            <ContactSubmissions />
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <SiteSettings />
            <TagManagement />
            <LanguageManagement />
          </TabsContent>

          {isSuperAdmin && (
            <TabsContent value="admins">
              <AdminManagement />
            </TabsContent>
          )}
        </Tabs>

        <DeleteConfirmDialog
          open={!!deleteRequestId}
          onOpenChange={(open) => { if (!open) setDeleteRequestId(null); }}
          onConfirm={() => deleteRequestId && deleteRequestMutation.mutate(deleteRequestId)}
          title="Delete this request?"
          description={'This action cannot be undone. Type "delete" to confirm.'}
        />
      </div>
    </Layout>
  );
}

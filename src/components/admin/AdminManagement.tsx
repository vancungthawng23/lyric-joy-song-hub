import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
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
import { UserPlus, Trash2, ShieldCheck, Crown } from 'lucide-react';
import { toast } from 'sonner';

interface AdminUser {
  id: string;
  user_id: string;
  role: 'user' | 'admin' | 'super_admin';
  created_at: string;
  profile?: {
    display_name: string | null;
    email: string | null;
    avatar_url: string | null;
  };
}

export function AdminManagement() {
  const queryClient = useQueryClient();
  const [newAdminEmail, setNewAdminEmail] = useState('');

  // Fetch all admin/super_admin roles with profile info
  const { data: admins, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      // Get all roles that are admin or super_admin
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('*')
        .in('role', ['admin', 'super_admin'])
        .order('created_at', { ascending: true });

      if (rolesError) throw rolesError;

      // Fetch profiles for these users
      const userIds = roles.map((r) => r.user_id);
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, display_name, email, avatar_url')
        .in('user_id', userIds);

      if (profilesError) throw profilesError;

      const profileMap = new Map(profiles.map((p) => [p.user_id, p]));

      return roles.map((role) => ({
        ...role,
        profile: profileMap.get(role.user_id) || null,
      })) as AdminUser[];
    },
  });

  // Add admin by email
  const addAdminMutation = useMutation({
    mutationFn: async (email: string) => {
      // Find user by email in profiles
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('email', email.trim().toLowerCase())
        .single();

      if (profileError || !profile) {
        throw new Error('No registered user found with that email. They must sign in at least once first.');
      }

      // Check if already an admin
      const { data: existingRole } = await supabase
        .from('user_roles')
        .select('id, role')
        .eq('user_id', profile.user_id)
        .in('role', ['admin', 'super_admin'])
        .single();

      if (existingRole) {
        throw new Error('This user is already an admin.');
      }

      // Update existing 'user' role to 'admin'
      const { data: userRole } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', profile.user_id)
        .eq('role', 'user')
        .single();

      if (userRole) {
        const { error } = await supabase
          .from('user_roles')
          .update({ role: 'admin' })
          .eq('id', userRole.id);
        if (error) throw error;
      } else {
        // Insert admin role if no user role exists
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: profile.user_id, role: 'admin' });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Admin added successfully!');
      setNewAdminEmail('');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  // Remove admin (set role back to 'user')
  const removeAdminMutation = useMutation({
    mutationFn: async (roleId: string) => {
      const { error } = await supabase
        .from('user_roles')
        .update({ role: 'user' })
        .eq('id', roleId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Admin removed. User is now a regular user.');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to remove admin');
    },
  });

  const handleAddAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    addAdminMutation.mutate(newAdminEmail);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Add Admin Form */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Add New Admin
          </CardTitle>
          <CardDescription>
            Enter the email of a registered user to grant them admin access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddAdmin} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 space-y-1">
              <Label htmlFor="admin-email" className="sr-only">Email</Label>
              <Input
                id="admin-email"
                type="email"
                placeholder="user@example.com"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                className="bg-secondary/50 border-border/50"
                required
              />
            </div>
            <Button
              type="submit"
              disabled={addAdminMutation.isPending || !newAdminEmail.trim()}
              className="gap-2"
            >
              <UserPlus className="h-4 w-4" />
              {addAdminMutation.isPending ? 'Adding...' : 'Add Admin'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Admin List */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Current Admins ({admins?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {admins && admins.length > 0 ? (
            <div className="space-y-3">
              {admins.map((admin) => {
                const isSuperAdmin = admin.role === 'super_admin';
                return (
                  <div
                    key={admin.id}
                    className="flex items-center justify-between gap-4 p-3 rounded-lg bg-secondary/30 border border-border/30"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {admin.profile?.avatar_url ? (
                        <img
                          src={admin.profile.avatar_url}
                          alt=""
                          className="h-9 w-9 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                          <ShieldCheck className="h-4 w-4 text-primary" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">
                          {admin.profile?.display_name || 'Unknown User'}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {admin.profile?.email || 'No email'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isSuperAdmin ? (
                        <Badge variant="default" className="gap-1 bg-primary/20 text-primary hover:bg-primary/20">
                          <Crown className="h-3 w-3" />
                          Super Admin
                        </Badge>
                      ) : (
                        <>
                          <Badge variant="secondary" className="gap-1">
                            <ShieldCheck className="h-3 w-3" />
                            Admin
                          </Badge>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Remove Admin</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to remove <strong>{admin.profile?.display_name || admin.profile?.email}</strong> as an admin? They will become a regular user.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => removeAdminMutation.mutate(admin.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Remove
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">
              No admins found.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

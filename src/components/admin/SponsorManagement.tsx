import { useState, useRef, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Save, X, ImageIcon, Upload } from 'lucide-react';
import { ImageCropDialog } from '@/components/shared/ImageCropDialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog';
import { toast } from 'sonner';

interface Sponsor {
  id: string;
  name: string;
  emoji: string;
  image_url: string | null;
  created_at: string;
}

const EMOJI_OPTIONS = ['🎧', '🎤', '📀', '🎵', '🎶', '🎸', '🎹', '🎺', '🎻', '🥁', '💿', '📻'];
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];

export function SponsorManagement() {
  const { isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSponsor, setEditingSponsor] = useState<Sponsor | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  // Form state
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🎵');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [isCropOpen, setIsCropOpen] = useState(false);

  // Fetch sponsors
  const { data: sponsors, isLoading } = useQuery({
    queryKey: ['admin-sponsors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sponsors')
        .select('*')
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return data as Sponsor[];
    },
  });

  // Create sponsor mutation
  const createMutation = useMutation({
    mutationFn: async (data: { name: string; emoji: string; imageFile?: File | null }) => {
      let imageUrl: string | null = null;

      if (data.imageFile) {
        const fileExt = data.imageFile.name.split('.').pop();
        const fileName = `${crypto.randomUUID()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('sponsor-images')
          .upload(fileName, data.imageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('sponsor-images')
          .getPublicUrl(fileName);

        imageUrl = publicUrl;
      }

      const { error } = await supabase
        .from('sponsors')
        .insert({
          name: data.name,
          emoji: data.emoji,
          image_url: imageUrl,
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-sponsors'] });
      queryClient.invalidateQueries({ queryKey: ['sponsors'] });
      toast.success('Sponsor added successfully!');
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to add sponsor');
    },
  });

  // Update sponsor mutation
  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; emoji: string; imageFile?: File | null; keepExistingImage?: boolean }) => {
      let imageUrl: string | null = null;

      if (data.imageFile) {
        // Delete old image if exists
        const existing = sponsors?.find(s => s.id === data.id);
        if (existing?.image_url) {
          const oldPath = existing.image_url.split('/').pop()?.split('?')[0];
          if (oldPath) {
            await supabase.storage.from('sponsor-images').remove([oldPath]);
          }
        }

        const fileExt = data.imageFile.name.split('.').pop();
        const fileName = `${crypto.randomUUID()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('sponsor-images')
          .upload(fileName, data.imageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('sponsor-images')
          .getPublicUrl(fileName);

        imageUrl = `${publicUrl}?t=${Date.now()}`;
      } else if (data.keepExistingImage) {
        const existing = sponsors?.find(s => s.id === data.id);
        imageUrl = existing?.image_url || null;
      }

      const { error } = await supabase
        .from('sponsors')
        .update({
          name: data.name,
          emoji: data.emoji,
          image_url: imageUrl,
        })
        .eq('id', data.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-sponsors'] });
      queryClient.invalidateQueries({ queryKey: ['sponsors'] });
      toast.success('Sponsor updated successfully!');
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update sponsor');
    },
  });

  // Delete sponsor mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('sponsors')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-sponsors'] });
      queryClient.invalidateQueries({ queryKey: ['sponsors'] });
      toast.success('Sponsor deleted successfully!');
      setDeleteId(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete sponsor');
    },
  });

  const resetForm = () => {
    setName('');
    setEmoji('🎵');
    setImageFile(null);
    setImagePreview(null);
    setEditingSponsor(null);
    setIsDialogOpen(false);
  };

  const openAddDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (sponsor: Sponsor) => {
    setEditingSponsor(sponsor);
    setName(sponsor.name);
    setEmoji(sponsor.emoji);
    setImageFile(null);
    setImagePreview(sponsor.image_url || null);
    setIsDialogOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error('Please upload a JPG, PNG, GIF, WebP, or SVG image');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Open crop dialog with the selected image
    const reader = new FileReader();
    reader.onloadend = () => {
      setCropSrc(reader.result as string);
      setIsCropOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = useCallback((croppedBlob: Blob) => {
    const croppedFile = new File([croppedBlob], 'sponsor-image.jpg', { type: 'image/jpeg' });
    setImageFile(croppedFile);
    setImagePreview(URL.createObjectURL(croppedBlob));
    setIsCropOpen(false);
    setCropSrc(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleCropClose = useCallback(() => {
    setIsCropOpen(false);
    setCropSrc(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = () => {
    if (!name.trim()) {
      toast.error('Please enter a sponsor name');
      return;
    }

    if (editingSponsor) {
      updateMutation.mutate({
        id: editingSponsor.id,
        name: name.trim(),
        emoji,
        imageFile: imageFile || undefined,
        keepExistingImage: !imageFile && !!imagePreview,
      });
    } else {
      createMutation.mutate({
        name: name.trim(),
        emoji,
        imageFile: imageFile || undefined,
      });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  // Banner content state - must be before any early returns
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerDescription, setBannerDescription] = useState('');
  const [bannerSponsorLabel, setBannerSponsorLabel] = useState('');
  const [bannerCtaText, setBannerCtaText] = useState('');
  const [bannerDismissText, setBannerDismissText] = useState('');
  const [isBannerEditing, setIsBannerEditing] = useState(false);
  const [isBannerSaving, setIsBannerSaving] = useState(false);

  // Fetch banner settings
  const { data: bannerSettings } = useQuery({
    queryKey: ['banner-settings-admin'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('id, banner_title, banner_description, banner_sponsor_label, banner_cta_text, banner_dismiss_text')
        .single();
      if (error) return null;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const openBannerEdit = () => {
    setBannerTitle(bannerSettings?.banner_title || 'Welcome to LyricVerse!');
    setBannerDescription(bannerSettings?.banner_description || '');
    setBannerSponsorLabel(bannerSettings?.banner_sponsor_label || 'Proudly sponsored by');
    setBannerCtaText(bannerSettings?.banner_cta_text || 'Start Exploring');
    setBannerDismissText(bannerSettings?.banner_dismiss_text || 'Maybe Later');
    setIsBannerEditing(true);
  };

  const saveBannerSettings = async () => {
    if (!bannerSettings?.id) return;
    setIsBannerSaving(true);
    try {
      const { error } = await supabase
        .from('site_settings')
        .update({
          banner_title: bannerTitle,
          banner_description: bannerDescription,
          banner_sponsor_label: bannerSponsorLabel,
          banner_cta_text: bannerCtaText,
          banner_dismiss_text: bannerDismissText,
        })
        .eq('id', bannerSettings.id);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['banner-settings-admin'] });
      queryClient.invalidateQueries({ queryKey: ['banner-settings'] });
      toast.success('Banner content updated!');
      setIsBannerEditing(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to save banner settings');
    } finally {
      setIsBannerSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Sponsor Banner Management</h2>
          <p className="text-sm text-muted-foreground">
            {sponsors?.length === 0
              ? 'No sponsors yet. Add sponsors to show the welcome banner.'
              : `${sponsors?.length} sponsor${sponsors?.length === 1 ? '' : 's'} configured`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={openBannerEdit} className="gap-2">
            <Pencil className="h-4 w-4" />
            Edit Banner Content
          </Button>
          <Button onClick={openAddDialog} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Sponsor
          </Button>
        </div>
      </div>

      {/* Banner Content Editor */}
      {isBannerEditing && (
        <Card className="border-primary/20 bg-card/50">
          <CardHeader>
            <CardTitle className="text-lg">Edit Banner Content</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="banner-title">Banner Title</Label>
              <Input
                id="banner-title"
                value={bannerTitle}
                onChange={(e) => setBannerTitle(e.target.value)}
                placeholder="e.g., Welcome to LyricVerse!"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="banner-desc">Description</Label>
              <Input
                id="banner-desc"
                value={bannerDescription}
                onChange={(e) => setBannerDescription(e.target.value)}
                placeholder="Banner description text"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="banner-sponsor-label">Sponsor Label</Label>
                <Input
                  id="banner-sponsor-label"
                  value={bannerSponsorLabel}
                  onChange={(e) => setBannerSponsorLabel(e.target.value)}
                  placeholder="e.g., Proudly sponsored by"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="banner-cta">Button Text</Label>
                <Input
                  id="banner-cta"
                  value={bannerCtaText}
                  onChange={(e) => setBannerCtaText(e.target.value)}
                  placeholder="e.g., Start Exploring"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="banner-dismiss">Dismiss Text</Label>
                <Input
                  id="banner-dismiss"
                  value={bannerDismissText}
                  onChange={(e) => setBannerDismissText(e.target.value)}
                  placeholder="e.g., Maybe Later"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setIsBannerEditing(false)}>Cancel</Button>
              <Button onClick={saveBannerSettings} disabled={isBannerSaving}>
                {isBannerSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sponsors Grid */}
      {sponsors && sponsors.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sponsors.map((sponsor) => (
            <Card key={sponsor.id} className="border-border/50 bg-card/50">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                    {sponsor.image_url ? (
                      <img
                        src={sponsor.image_url}
                        alt={sponsor.name}
                        className="w-full h-full object-cover rounded-lg"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                          (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : (
                      <span className="text-xl">{sponsor.emoji}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{sponsor.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      Added {new Date(sponsor.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEditDialog(sponsor)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {isSuperAdmin && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteId(sponsor.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <ImageIcon className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-medium mb-1">No sponsors yet</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">
              Add sponsors to display the welcome banner on the homepage
            </p>
            <Button onClick={openAddDialog} variant="outline" className="gap-2">
              <Plus className="h-4 w-4" />
              Add Your First Sponsor
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingSponsor ? 'Edit Sponsor' : 'Add New Sponsor'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="sponsor-name">Sponsor Name *</Label>
              <Input
                id="sponsor-name"
                placeholder="Enter sponsor name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Emoji Icon</Label>
              <div className="flex flex-wrap gap-2">
                {EMOJI_OPTIONS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => setEmoji(e)}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg transition-colors ${
                      emoji === e
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary hover:bg-secondary/80'
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Sponsor Image (optional)</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                onChange={handleFileChange}
                className="hidden"
              />
              {imagePreview ? (
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-lg bg-primary/20 overflow-hidden">
                    <img
                      src={imagePreview}
                      alt="Sponsor preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Change Image
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={removeImage}
                    >
                      <X className="mr-1 h-3 w-3" />
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex flex-col items-center justify-center gap-2 p-6 rounded-lg border-2 border-dashed border-border hover:border-primary/50 transition-colors cursor-pointer"
                >
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Click to upload an image
                  </span>
                  <span className="text-xs text-muted-foreground">
                    JPG, PNG, GIF, WebP, SVG (max 5MB)
                  </span>
                </button>
              )}
              <p className="text-xs text-muted-foreground">
                If provided, the image will be used instead of the emoji
              </p>
            </div>

            {/* Preview */}
            <div className="p-4 rounded-lg bg-secondary/50 border border-border/50">
              <p className="text-xs text-muted-foreground mb-2">Preview</p>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center overflow-hidden">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl">{emoji}</span>
                  )}
                </div>
                <span className="text-sm">{name || 'Sponsor Name'}</span>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={resetForm} disabled={isPending}>
              <X className="mr-2 h-4 w-4" />
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isPending || !name.trim()}>
              <Save className="mr-2 h-4 w-4" />
              {isPending ? 'Saving...' : editingSponsor ? 'Update' : 'Add Sponsor'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => { if (!open) setDeleteId(null); }}
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        title="Delete Sponsor?"
        description={'This will permanently remove this sponsor from the banner. Type "delete" to confirm.'}
      />

      {/* Image Crop Dialog */}
      {cropSrc && (
        <ImageCropDialog
          open={isCropOpen}
          imageSrc={cropSrc}
          onClose={handleCropClose}
          onCropComplete={handleCropComplete}
          aspectRatio={1}
          cropShape="rect"
          title="Adjust Sponsor Image"
        />
      )}
    </div>
  );
}

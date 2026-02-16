import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Save, Globe, Upload, X, Loader2, Circle, Square, RectangleHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ImageCropDialog } from '@/components/shared/ImageCropDialog';

interface SiteSettings {
  id: string;
  site_title: string;
  logo_url: string | null;
  logo_shape: string;
  welcome_message: string;
  banner_icon_url: string | null;
}

type LogoShape = 'circle' | 'rounded' | 'square';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];

const shapeOptions: { value: LogoShape; label: string; icon: React.ReactNode; className: string }[] = [
  { value: 'circle', label: 'Circle', icon: <Circle className="h-4 w-4" />, className: 'rounded-full' },
  { value: 'rounded', label: 'Rounded', icon: <RectangleHorizontal className="h-4 w-4" />, className: 'rounded-lg' },
  { value: 'square', label: 'Square', icon: <Square className="h-4 w-4" />, className: 'rounded-none' },
];

export function SiteSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerIconInputRef = useRef<HTMLInputElement>(null);
  const [siteTitle, setSiteTitle] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [logoShape, setLogoShape] = useState<LogoShape>('rounded');
  const [welcomeMessage, setWelcomeMessage] = useState('Welcome back! 👋');
  const [bannerIconUrl, setBannerIconUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingBannerIcon, setIsUploadingBannerIcon] = useState(false);
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [pendingImageSrc, setPendingImageSrc] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [cropTarget, setCropTarget] = useState<'logo' | 'banner-icon'>('logo');

  const { data: settings, isLoading } = useQuery({
    queryKey: ['site-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .single();
      if (error) throw error;
      return data as SiteSettings;
    },
  });

  useEffect(() => {
    if (settings) {
      setSiteTitle(settings.site_title);
      setLogoUrl(settings.logo_url || '');
      setLogoShape((settings.logo_shape as LogoShape) || 'rounded');
      setWelcomeMessage(settings.welcome_message || 'Welcome back! 👋');
      setBannerIconUrl(settings.banner_icon_url || '');
    }
  }, [settings]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, target: 'logo' | 'banner-icon') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast({ title: 'Invalid file type', description: 'Please upload a JPG, PNG, GIF, WebP, or SVG image.', variant: 'destructive' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Please upload an image smaller than 5MB.', variant: 'destructive' });
      return;
    }

    if (file.type === 'image/svg+xml') {
      uploadFile(file, target);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setPendingImageSrc(reader.result as string);
      setPendingFile(file);
      setCropTarget(target);
      setCropDialogOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    setCropDialogOpen(false);
    setPendingImageSrc(null);
    const ext = pendingFile?.name.split('.').pop() || 'jpg';
    const croppedFile = new File([croppedBlob], `cropped-${cropTarget}.${ext}`, { type: 'image/jpeg' });
    setPendingFile(null);
    await uploadFile(croppedFile, cropTarget);
  };

  const uploadFile = async (file: File, target: 'logo' | 'banner-icon') => {
    const setUploading = target === 'logo' ? setIsUploading : setIsUploadingBannerIcon;
    const setUrl = target === 'logo' ? setLogoUrl : setBannerIconUrl;
    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${target}-${Date.now()}.${fileExt}`;
      const filePath = `${target}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('site-assets')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('site-assets')
        .getPublicUrl(filePath);

      setUrl(publicUrl);
      toast({ title: `${target === 'logo' ? 'Logo' : 'Banner icon'} uploaded`, description: 'Click Save Settings to apply changes.' });
    } catch (error: any) {
      toast({ title: 'Upload failed', description: error.message, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const removeLogo = () => {
    setLogoUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!settings?.id) throw new Error('No settings found');
      const { error } = await supabase
        .from('site_settings')
        .update({
          site_title: siteTitle,
          logo_url: logoUrl || null,
          logo_shape: logoShape,
          welcome_message: welcomeMessage,
          banner_icon_url: bannerIconUrl || null,
        } as any)
        .eq('id', settings.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-settings'] });
      toast({
        title: 'Settings saved',
        description: 'Your site settings have been updated successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleSave = () => {
    if (!siteTitle.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Site title is required.',
        variant: 'destructive',
      });
      return;
    }
    updateMutation.mutate();
  };

  const getShapeClass = (shape: LogoShape) => {
    return shapeOptions.find(s => s.value === shape)?.className || 'rounded-lg';
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="h-6 w-32 bg-muted animate-pulse rounded" />
          <div className="h-4 w-48 bg-muted animate-pulse rounded" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-10 bg-muted animate-pulse rounded" />
          <div className="h-10 bg-muted animate-pulse rounded" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5" />
          Site Settings
        </CardTitle>
        <CardDescription>
          Customize your website's title and logo
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="siteTitle">Site Title</Label>
          <Input
            id="siteTitle"
            value={siteTitle}
            onChange={(e) => setSiteTitle(e.target.value)}
            placeholder="Enter site title"
          />
          <p className="text-xs text-muted-foreground">
            This will be displayed in the navbar and browser tab
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="welcomeMessage">Welcome Message</Label>
          <Input
            id="welcomeMessage"
            value={welcomeMessage}
            onChange={(e) => setWelcomeMessage(e.target.value)}
            placeholder="Welcome back! 👋"
          />
          <p className="text-xs text-muted-foreground">
            Shown as a toast notification when users sign in (displays for 2 seconds)
          </p>
        </div>

        <div className="space-y-4">
          <Label>Logo</Label>
          
          {/* Logo Preview with Shape */}
          <div className="flex flex-col items-center gap-4 p-6 rounded-lg bg-muted/50 border">
            <div 
              className={cn(
                "w-24 h-24 overflow-hidden bg-primary/20 flex items-center justify-center transition-all duration-300 border-2 border-dashed border-primary/30",
                getShapeClass(logoShape)
              )}
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Logo preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Upload className="w-8 h-8 text-primary/50" />
              )}
            </div>
            <p className="font-display text-xl font-bold">{siteTitle || 'Site Title'}</p>
            
            {logoUrl && (
              <Button
                variant="ghost"
                size="sm"
                onClick={removeLogo}
                className="text-destructive hover:text-destructive"
              >
                <X className="h-4 w-4 mr-1" />
                Remove Logo
              </Button>
            )}
          </div>

          {/* Shape Selector */}
          <div className="space-y-2">
            <Label>Logo Shape</Label>
            <div className="flex gap-2">
              {shapeOptions.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  variant={logoShape === option.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setLogoShape(option.value)}
                  className="flex-1 gap-2"
                >
                  {option.icon}
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Upload Button */}
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
              onChange={(e) => handleFileSelect(e, 'logo')}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="w-full"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Logo Image
                </>
              )}
            </Button>

            {/* Or use URL */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or enter URL</span>
              </div>
            </div>

            <Input
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://example.com/logo.png"
            />
          </div>
        </div>

        {/* Banner Icon */}
        <div className="space-y-4">
          <Label>Banner Icon</Label>
          <p className="text-xs text-muted-foreground">
            The icon displayed at the top of the welcome banner popup
          </p>
          <div className="flex flex-col items-center gap-4 p-6 rounded-lg bg-muted/50 border">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center overflow-hidden">
              {bannerIconUrl ? (
                <img src={bannerIconUrl} alt="Banner icon" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl">🎵</span>
              )}
            </div>
            {bannerIconUrl && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setBannerIconUrl('')}
                className="text-destructive hover:text-destructive"
              >
                <X className="h-4 w-4 mr-1" />
                Remove Icon
              </Button>
            )}
          </div>
          <input
            ref={bannerIconInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
            onChange={(e) => handleFileSelect(e, 'banner-icon')}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => bannerIconInputRef.current?.click()}
            disabled={isUploadingBannerIcon}
            className="w-full"
          >
            {isUploadingBannerIcon ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Upload Banner Icon
              </>
            )}
          </Button>
        </div>

        <Button
          onClick={handleSave}
          disabled={updateMutation.isPending}
          className="w-full sm:w-auto"
        >
          <Save className="h-4 w-4 mr-2" />
          {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
        </Button>
      </CardContent>

      {pendingImageSrc && (
        <ImageCropDialog
          open={cropDialogOpen}
          imageSrc={pendingImageSrc}
          onClose={() => {
            setCropDialogOpen(false);
            setPendingImageSrc(null);
            setPendingFile(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            if (bannerIconInputRef.current) bannerIconInputRef.current.value = '';
          }}
          onCropComplete={handleCropComplete}
          aspectRatio={1}
          cropShape="round"
          title={cropTarget === 'logo' ? 'Adjust Logo' : 'Adjust Banner Icon'}
        />
      )}
    </Card>
  );
}

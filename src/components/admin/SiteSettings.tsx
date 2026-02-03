import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Save, Globe, Image } from 'lucide-react';

interface SiteSettings {
  id: string;
  site_title: string;
  logo_url: string | null;
}

export function SiteSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [siteTitle, setSiteTitle] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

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
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!settings?.id) throw new Error('No settings found');
      const { error } = await supabase
        .from('site_settings')
        .update({
          site_title: siteTitle,
          logo_url: logoUrl || null,
        })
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
          <Label htmlFor="logoUrl">Logo URL</Label>
          <Input
            id="logoUrl"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://example.com/logo.png"
          />
          <p className="text-xs text-muted-foreground">
            Leave empty to use the default music icon
          </p>
        </div>

        {logoUrl && (
          <div className="space-y-2">
            <Label>Logo Preview</Label>
            <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50 border">
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-primary/20 flex items-center justify-center">
                <img
                  src={logoUrl}
                  alt="Logo preview"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.parentElement?.querySelector('.fallback-icon')?.classList.remove('hidden');
                  }}
                />
                <Image className="w-5 h-5 text-primary fallback-icon hidden" />
              </div>
              <span className="font-display text-xl font-bold">{siteTitle || 'Site Title'}</span>
            </div>
          </div>
        )}

        <Button
          onClick={handleSave}
          disabled={updateMutation.isPending}
          className="w-full sm:w-auto"
        >
          <Save className="h-4 w-4 mr-2" />
          {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
        </Button>
      </CardContent>
    </Card>
  );
}

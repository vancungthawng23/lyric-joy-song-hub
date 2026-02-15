import { useState } from 'react';
import { X, Plus, Globe } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useLanguages, useSongLanguages, useManageSongLanguages } from '@/hooks/useLanguages';
import { toast } from 'sonner';

interface LanguageSelectorProps {
  songId: string;
}

export function LanguageSelector({ songId }: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const { data: allLanguages = [] } = useLanguages();
  const { data: songLanguages = [] } = useSongLanguages(songId);
  const { addLanguage, removeLanguage, createAndAddLanguage } = useManageSongLanguages(songId);

  const assignedIds = new Set(songLanguages.map(l => l.id));
  const available = allLanguages.filter(l => !assignedIds.has(l.id));

  const handleAdd = (id: string) => {
    addLanguage.mutate(id, {
      onError: (e: any) => toast.error(e.message || 'Failed to add language'),
    });
  };

  const handleRemove = (id: string) => {
    removeLanguage.mutate(id, {
      onError: (e: any) => toast.error(e.message || 'Failed to remove language'),
    });
  };

  const handleCreate = () => {
    const name = newName.trim();
    if (!name) return;
    if (allLanguages.some(l => l.name.toLowerCase() === name.toLowerCase())) {
      toast.error('Language already exists');
      return;
    }
    createAndAddLanguage.mutate(name, {
      onSuccess: () => setNewName(''),
      onError: (e: any) => toast.error(e.message || 'Failed to create language'),
    });
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium flex items-center gap-2">
        <Globe className="h-4 w-4" />
        Languages
      </label>

      <div className="flex flex-wrap gap-1.5">
        {songLanguages.map(lang => (
          <Badge key={lang.id} variant="secondary" className="gap-1 pr-1">
            {lang.name}
            <button
              onClick={() => handleRemove(lang.id)}
              className="ml-0.5 hover:text-destructive transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-6 gap-1 text-xs px-2">
              <Plus className="h-3 w-3" />
              Add
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-2" align="start">
            <div className="space-y-2">
              {available.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {available.map(lang => (
                    <button
                      key={lang.id}
                      onClick={() => handleAdd(lang.id)}
                      className="text-xs px-2 py-1 rounded-full bg-secondary hover:bg-secondary/80 transition-colors"
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-1">
                <Input
                  placeholder="New language..."
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleCreate()}
                  className="h-7 text-xs"
                />
                <Button
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={handleCreate}
                  disabled={!newName.trim() || createAndAddLanguage.isPending}
                >
                  Create
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

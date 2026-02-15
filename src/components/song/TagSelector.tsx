import { useState } from 'react';
import { X, Plus, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useTags, useSongTags, useManageSongTags, type Tag as TagType } from '@/hooks/useTags';
import { toast } from 'sonner';

interface TagSelectorProps {
  songId: string;
}

export function TagSelector({ songId }: TagSelectorProps) {
  const [open, setOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const { data: allTags = [] } = useTags();
  const { data: songTags = [] } = useSongTags(songId);
  const { addTag, removeTag, createAndAddTag } = useManageSongTags(songId);

  const assignedTagIds = new Set(songTags.map(t => t.id));
  const availableTags = allTags.filter(t => !assignedTagIds.has(t.id));

  const handleAddTag = (tagId: string) => {
    addTag.mutate(tagId, {
      onError: (e: any) => toast.error(e.message || 'Failed to add tag'),
    });
  };

  const handleRemoveTag = (tagId: string) => {
    removeTag.mutate(tagId, {
      onError: (e: any) => toast.error(e.message || 'Failed to remove tag'),
    });
  };

  const handleCreateTag = () => {
    const name = newTagName.trim();
    if (!name) return;
    if (allTags.some(t => t.name.toLowerCase() === name.toLowerCase())) {
      toast.error('Tag already exists');
      return;
    }
    createAndAddTag.mutate(name, {
      onSuccess: () => setNewTagName(''),
      onError: (e: any) => toast.error(e.message || 'Failed to create tag'),
    });
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium flex items-center gap-2">
        <Tag className="h-4 w-4" />
        Tags
      </label>

      {/* Current tags */}
      <div className="flex flex-wrap gap-1.5">
        {songTags.map(tag => (
          <Badge key={tag.id} variant="secondary" className="gap-1 pr-1">
            {tag.name}
            <button
              onClick={() => handleRemoveTag(tag.id)}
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
              {availableTags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {availableTags.map(tag => (
                    <button
                      key={tag.id}
                      onClick={() => handleAddTag(tag.id)}
                      className="text-xs px-2 py-1 rounded-full bg-secondary hover:bg-secondary/80 transition-colors"
                    >
                      {tag.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-1">
                <Input
                  placeholder="New tag..."
                  value={newTagName}
                  onChange={e => setNewTagName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleCreateTag()}
                  className="h-7 text-xs"
                />
                <Button
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={handleCreateTag}
                  disabled={!newTagName.trim() || createAndAddTag.isPending}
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

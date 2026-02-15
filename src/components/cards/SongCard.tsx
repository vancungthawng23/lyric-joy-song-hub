import { Link } from 'react-router-dom';
import { Music, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { songUrl } from '@/lib/urlHelpers';

interface SongCardProps {
  id: string;
  title: string;
  artistName: string;
  artistId: string;
  coverImageUrl?: string | null;
  album?: string | null;
  tags?: { id: string; name: string }[];
  languages?: { id: string; name: string }[];
}

export function SongCard({ id, title, artistName, artistId, coverImageUrl, album, tags, languages }: SongCardProps) {
  return (
    <Link
      to={songUrl(id, artistName, title)}
      className="group block hover-lift"
    >
      {coverImageUrl && (
        <div className="relative aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-secondary to-muted mb-3">
          <img
            src={coverImageUrl}
            alt={`${title} cover`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center transform scale-0 group-hover:scale-100 transition-transform duration-300 shadow-lg">
              <Play className="w-6 h-6 text-primary-foreground ml-1" fill="currentColor" />
            </div>
          </div>
        </div>
      )}
      <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">
        {title}
      </h3>
      <Link
        to={`/artist/${artistId}`}
        onClick={(e) => e.stopPropagation()}
        className="text-sm text-muted-foreground hover:text-primary transition-colors line-clamp-1"
      >
        {artistName}
      </Link>
      {album && (
        <p className="text-xs text-muted-foreground/70 line-clamp-1 mt-0.5">
          {album}
        </p>
      )}
      {(tags && tags.length > 0 || languages && languages.length > 0) && (
        <div className="flex flex-wrap gap-1 mt-1.5">
          {tags?.slice(0, 3).map(tag => (
            <Badge key={tag.id} variant="secondary" className="text-[10px] px-1.5 py-0">
              {tag.name}
            </Badge>
          ))}
          {languages?.slice(0, 2).map(lang => (
            <Badge key={lang.id} variant="outline" className="text-[10px] px-1.5 py-0">
              {lang.name}
            </Badge>
          ))}
        </div>
      )}
    </Link>
  );
}

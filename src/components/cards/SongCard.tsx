import { Link } from 'react-router-dom';
import { Music, Play } from 'lucide-react';

interface SongCardProps {
  id: string;
  title: string;
  artistName: string;
  artistId: string;
  coverImageUrl?: string | null;
  album?: string | null;
}

export function SongCard({ id, title, artistName, artistId, coverImageUrl, album }: SongCardProps) {
  return (
    <Link
      to={`/song/${id}`}
      className="group block hover-lift"
    >
      <div className="relative aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-secondary to-muted mb-3">
        {coverImageUrl ? (
          <img
            src={coverImageUrl}
            alt={`${title} cover`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10">
            <Music className="w-12 h-12 text-primary/30" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center transform scale-0 group-hover:scale-100 transition-transform duration-300 shadow-lg">
            <Play className="w-6 h-6 text-primary-foreground ml-1" fill="currentColor" />
          </div>
        </div>
      </div>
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
    </Link>
  );
}

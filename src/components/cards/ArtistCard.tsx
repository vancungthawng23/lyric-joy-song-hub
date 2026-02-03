import { Link } from 'react-router-dom';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

interface ArtistCardProps {
  id: string;
  name: string;
  imageUrl?: string | null;
  songCount?: number;
}

export function ArtistCard({ id, name, imageUrl, songCount }: ArtistCardProps) {
  return (
    <Link
      to={`/artist/${id}`}
      className="group flex items-center gap-3 p-3 rounded-xl hover:bg-card/50 transition-colors"
    >
      <Avatar className="h-12 w-12 ring-2 ring-background shadow-md group-hover:ring-primary/20 transition-all">
        <AvatarImage 
          src={imageUrl || undefined} 
          alt={name}
          className="object-cover"
        />
        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary font-semibold">
          {name.slice(0, 2).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
          {name}
        </h3>
        {songCount !== undefined && (
          <p className="text-sm text-muted-foreground">
            {songCount} {songCount === 1 ? 'song' : 'songs'}
          </p>
        )}
      </div>
    </Link>
  );
}

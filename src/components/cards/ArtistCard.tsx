import { Link } from 'react-router-dom';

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
      className="group block hover-lift"
    >
      <div className="relative aspect-square rounded-full overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20 mb-4">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-4xl font-display font-bold text-primary/50">
              {name.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>
      <h3 className="font-display font-semibold text-center text-foreground group-hover:text-primary transition-colors">
        {name}
      </h3>
      {songCount !== undefined && (
        <p className="text-sm text-muted-foreground text-center">
          {songCount} {songCount === 1 ? 'song' : 'songs'}
        </p>
      )}
    </Link>
  );
}

import { MapPin, Pencil } from "lucide-react";
import ArtistFollowButton from "./ArtistFollowButton";
import { artistPracticeLabel, type ArtistRecord } from "@/lib/artist-media";

interface Props {
  artist: ArtistRecord;
  isOwner: boolean;
  onEdit: () => void;
}

const ArtistProfileHeader = ({ artist, isOwner, onEdit }: Props) => {
  const practice = artist.subtype || artistPracticeLabel(artist.type);
  const chips = [...new Set([...(artist.styles || []), ...(artist.tags || [])])];

  return (
    <header className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-secondary text-3xl font-bold text-primary">
          {artist.image_url ? (
            <img src={artist.image_url} alt="" className="h-full w-full object-cover" />
          ) : (
            artist.name[0]?.toUpperCase()
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold text-foreground">{artist.name}</h1>
          {(practice || artist.location) && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              {practice && <span>{practice}</span>}
              {practice && artist.location && <span aria-hidden>·</span>}
              {artist.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {artist.location}
                </span>
              )}
            </p>
          )}
          {artist.bio && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/85">{artist.bio}</p>}
          {chips.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {chips.map((tag) => (
                <span key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-[11px] text-muted-foreground">{tag}</span>
              ))}
            </div>
          )}
          {isOwner && !artist.is_discoverable && (
            <p className="mt-3 text-xs text-muted-foreground">
              {artist.artist_media.length
                ? "Hidden from Follow. Signed-in people with this link can still open the page."
                : "Hidden from Follow until you add a demo or a photo of the work."}
            </p>
          )}
        </div>
        <div className="sm:w-40">
          {isOwner ? (
            <button
              type="button"
              onClick={onEdit}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-2.5 text-sm font-semibold text-foreground"
            >
              <Pencil className="h-4 w-4" /> Edit intro
            </button>
          ) : (
            <ArtistFollowButton artistId={artist.id} artistName={artist.name} size="block" />
          )}
        </div>
      </div>
    </header>
  );
};

export default ArtistProfileHeader;

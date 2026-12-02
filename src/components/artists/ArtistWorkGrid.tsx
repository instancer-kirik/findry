import { Link } from "react-router-dom";
import { LogIn, Plus } from "lucide-react";
import ArtistMediaPreview from "./ArtistMediaPreview";
import type { ArtistMediaRecord } from "@/lib/artist-media";

interface Props {
  artistName: string;
  media: ArtistMediaRecord[];
  signedIn: boolean;
  hiddenMediaCount: number;
  isOwner: boolean;
  onEdit: () => void;
}

const ArtistWorkGrid = ({ artistName, media, signedIn, hiddenMediaCount, isOwner, onEdit }: Props) => {
  const locked = !signedIn && hiddenMediaCount > 0;

  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold text-foreground">Work</h2>
      {media.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {media.map((item) => (
            <ArtistMediaPreview key={item.id} item={item} artistName={artistName} />
          ))}
        </div>
      )}
      {locked ? (
        <div className={`${media.length ? "mt-3" : ""} rounded-2xl border border-dashed border-border bg-card/50 p-6 text-center`}>
          <LogIn className="mx-auto mb-3 h-8 w-8 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Sign in to see the work</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Demos and photos of the work are only shared with signed-in members.
          </p>
          <Link to="/login" className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">Sign in</Link>
        </div>
      ) : media.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-6 text-center">
          <Plus className="mx-auto mb-3 h-8 w-8 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">
            {isOwner ? "Add a demo or a photo of the work" : "Nothing shared here yet"}
          </h3>
          {isOwner && (
            <button type="button" onClick={onEdit} className="mt-4 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">
              Add work
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
};

export default ArtistWorkGrid;

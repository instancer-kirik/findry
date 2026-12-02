import { Link } from "react-router-dom";
import { Package } from "lucide-react";
import type { ArtistListing } from "@/lib/artist-media";

interface Props {
  listings: ArtistListing[];
}

const listingLabel = (listing: ArtistListing) => {
  const role = listing.subtype || listing.type.replace(/_/g, " ");
  return [role, listing.location].filter(Boolean).join(" · ");
};

const ArtistListingList = ({ listings }: Props) => {
  if (!listings.length) return null;

  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold text-foreground">Available</h2>
      <ul className="space-y-2">
        {listings.map((listing) => (
          <li key={listing.id}>
            <Link
              to={`/resources/${listing.id}`}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:bg-secondary/40"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary">
                {listing.image_url ? (
                  <img src={listing.image_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Package className="h-5 w-5 text-primary" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{listing.name}</p>
                <p className="truncate text-xs capitalize text-muted-foreground">{listingLabel(listing)}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ArtistListingList;

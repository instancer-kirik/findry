import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Layout from "@/components/layout/Layout";
import ArtistListingList from "@/components/artists/ArtistListingList";
import ArtistProfileHeader from "@/components/artists/ArtistProfileHeader";
import ArtistStudioSheet from "@/components/artists/ArtistStudioSheet";
import ArtistWorkGrid from "@/components/artists/ArtistWorkGrid";
import { useArtistProfile } from "@/hooks/use-artist-follows";
import { useAuth } from "@/hooks/use-auth";

const ArtistProfile = () => {
  const { artistId } = useParams<{ artistId: string }>();
  const { user, loading: authLoading } = useAuth();
  const profile = useArtistProfile(artistId);
  const [studioOpen, setStudioOpen] = useState(false);
  const artist = profile.data;
  const isOwner = !!user && !!artist?.owner_id && user.id === artist.owner_id;

  return (
    <Layout>
      <div className="container mx-auto max-w-3xl px-4 pb-20 pt-24">
        <Link to="/follow" className="text-xs font-semibold text-muted-foreground hover:text-foreground">
          Follow
        </Link>

        {profile.isLoading || authLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
        ) : profile.isError ? (
          <div className="mt-6 rounded-2xl border border-destructive/30 bg-card p-5 text-center">
            <p className="text-sm text-foreground">This page could not load.</p>
            <button type="button" onClick={() => profile.refetch()} className="mt-3 rounded-lg bg-secondary px-4 py-2 text-xs font-semibold text-foreground">Try again</button>
          </div>
        ) : !artist ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-card/50 p-6 text-center">
            <h1 className="text-lg font-semibold text-foreground">This page is not available</h1>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              The artist may have been removed, or the link is no longer public.
            </p>
            <Link to="/discover?type=artists" className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">
              Browse artists
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-8">
            <ArtistProfileHeader artist={artist} isOwner={isOwner} onEdit={() => setStudioOpen(true)} />
            <ArtistWorkGrid
              artistName={artist.name}
              media={artist.artist_media}
              signedIn={!!user}
              hiddenMediaCount={artist.hiddenMediaCount}
              isOwner={isOwner}
              onEdit={() => setStudioOpen(true)}
            />
            <ArtistListingList listings={artist.listings} />
          </div>
        )}
      </div>
      {isOwner && <ArtistStudioSheet open={studioOpen} onOpenChange={setStudioOpen} />}
    </Layout>
  );
};

export default ArtistProfile;

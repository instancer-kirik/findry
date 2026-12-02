import { Link } from "react-router-dom";
import { Check, Loader2, Plus } from "lucide-react";
import { useArtistFollows, useToggleArtistFollow } from "@/hooks/use-artist-follows";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "@/hooks/use-toast";

interface Props {
  artistId: string;
  artistName: string;
  size?: "compact" | "block";
}

const ArtistFollowButton = ({ artistId, artistName, size = "compact" }: Props) => {
  const { user } = useAuth();
  const { data: follows } = useArtistFollows();
  const toggleFollow = useToggleArtistFollow();
  const following = follows?.has(artistId) || false;
  const pending = toggleFollow.isPending && toggleFollow.variables?.artistId === artistId;

  const handleFollow = async () => {
    try {
      await toggleFollow.mutateAsync({ artistId, following });
      toast({ title: following ? `Unfollowed ${artistName}` : `Following ${artistName}` });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Could not update this follow.";
      toast({ title: message, variant: "destructive" });
    }
  };

  const className = size === "block"
    ? "flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50"
    : "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50";
  const tone = following ? "bg-secondary text-foreground" : "bg-primary text-primary-foreground";

  if (!user) {
    return (
      <Link to="/login" className={`${className} ${tone}`}>
        Sign in to follow
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={handleFollow}
      disabled={toggleFollow.isPending}
      aria-label={following ? `Unfollow ${artistName}` : `Follow ${artistName}`}
      className={`${className} ${tone}`}
    >
      {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : following ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
      {following ? "Following" : "Follow"}
    </button>
  );
};

export default ArtistFollowButton;

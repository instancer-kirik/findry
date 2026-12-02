import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import type { ArtistRecord } from "@/lib/artist-media";

interface Props {
  fullName: string;
  username: string;
  bio: string;
  artist: ArtistRecord | null;
  onSave: (values: { full_name: string; username: string; bio: string }) => Promise<unknown>;
}

const AccountSettings = ({ fullName: initialFullName, username: initialUsername, bio: initialBio, artist, onSave }: Props) => {
  const [fullName, setFullName] = useState(initialFullName);
  const [username, setUsername] = useState(initialUsername);
  const [bio, setBio] = useState(initialBio);
  const [saving, setSaving] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!username.trim()) {
      toast({ title: "Add a username.", variant: "destructive" });
      return;
    }
    setSaving(true);
    const result = await onSave({
      full_name: fullName.trim(),
      username: username.trim(),
      bio: bio.trim(),
    });
    setSaving(false);
    const failure = result && typeof result === "object" && "error" in result ? result.error : null;
    if (failure) {
      const message = typeof failure === "object" && failure && "message" in failure ? String(failure.message) : "Could not save this account.";
      toast({ title: message, variant: "destructive" });
      return;
    }
    toast({ title: "Account saved." });
  };

  return (
    <form onSubmit={save} className="space-y-4 rounded-lg border bg-card p-5">
      <div>
        <h3 className="text-lg font-semibold">Account</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          This is the login profile. The name, practice, and work people follow live on the artist page this account owns.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="account-name">Name</Label>
        <Input id="account-name" value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={80} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="account-username">Username</Label>
        <Input id="account-username" value={username} onChange={(event) => setUsername(event.target.value)} maxLength={40} required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="account-bio">Account bio</Label>
        <Textarea id="account-bio" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={300} rows={3} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save account
        </Button>
        {artist ? (
          <Button type="button" variant="outline" asChild>
            <Link to={`/artist/${artist.id}`}>Open artist page</Link>
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">Create an artist page from Overview to give this account something people can follow.</p>
        )}
      </div>
    </form>
  );
};

export default AccountSettings;

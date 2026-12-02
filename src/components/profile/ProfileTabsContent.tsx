import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Profile } from '@/types/profile';
import { Plus, MapPin, Package } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { useOwnArtist } from '@/hooks/use-artist-follows';
import { artistPracticeLabel } from '@/lib/artist-media';
import ProfileCalendar from './ProfileCalendar';
import LinkedAccounts from './LinkedAccounts';
import AccountSettings from './AccountSettings';

interface ProfileTabsContentProps {
  profile: Profile;
  isOwnProfile: boolean;
  onEditArtist: () => void;
  onSaveAccount: (values: { full_name: string; username: string; bio: string }) => Promise<unknown>;
}

const ProfileTabsContent: React.FC<ProfileTabsContentProps> = ({
  profile,
  isOwnProfile,
  onEditArtist,
  onSaveAccount,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const ownArtist = useOwnArtist(isOwnProfile);
  const artist = ownArtist.data;
  const [resources, setResources] = useState<any[]>([]);
  const [loadingResources, setLoadingResources] = useState(false);

  useEffect(() => {
    if (isOwnProfile && user) {
      fetchUserResources();
    }
  }, [isOwnProfile, user]);

  const fetchUserResources = async () => {
    if (!user) return;
    
    setLoadingResources(true);
    try {
      // Get resource IDs from content_ownership
      const { data: ownership, error: ownershipError } = await supabase
        .from('content_ownership')
        .select('content_id')
        .eq('owner_id', user.id)
        .eq('content_type', 'resource');

      if (ownershipError) throw ownershipError;

      if (ownership && ownership.length > 0) {
        const resourceIds = ownership.map(o => o.content_id);
        
        // Fetch actual resources
        const { data: resourcesData, error: resourcesError } = await supabase
          .from('resources')
          .select('*')
          .in('id', resourceIds);

        if (resourcesError) throw resourcesError;
        setResources(resourcesData || []);
      }
    } catch (error) {
      console.error('Error fetching user resources:', error);
    } finally {
      setLoadingResources(false);
    }
  };

  // Tabs component should wrap TabsContent, but it's already in the parent component (ProfileTabs)
  // Just return the TabsContent elements which will be used within a Tabs parent
  return (
    <>
      <TabsContent value="overview" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Artist page</CardTitle>
            <CardDescription>
              {profile.full_name || profile.username || "This account"} owns the artist page. People follow that page. This account profile stays the login and settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {ownArtist.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading the artist page…</p>
            ) : artist ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{artist.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {[artist.subtype || artistPracticeLabel(artist.type), artist.is_discoverable ? "Visible in Follow" : "Hidden from Follow"].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" asChild>
                    <Link to={`/artist/${artist.id}`}>Open artist page</Link>
                  </Button>
                  {isOwnProfile && <Button onClick={onEditArtist}>Edit artist page</Button>}
                </div>
              </div>
            ) : isOwnProfile ? (
              <Button onClick={onEditArtist}>Create your artist page</Button>
            ) : (
              <p className="text-sm text-muted-foreground">No artist page yet.</p>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="content">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-semibold">Work on the artist page</h3>
            {isOwnProfile && (
              <Button onClick={onEditArtist}>
                <Plus className="mr-2 h-4 w-4" />
                Add work
              </Button>
            )}
          </div>
          {artist?.artist_media.length ? (
            <ul className="space-y-2">
              {artist.artist_media.map((item) => (
                <li key={item.id} className="rounded-lg border px-4 py-3">
                  <p className="font-medium">{item.title}</p>
                  <p className="text-sm capitalize text-muted-foreground">{item.kind === "audio" ? "Demo" : "Image"}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-lg border bg-muted/20 px-4 py-12 text-center">
              <p className="text-muted-foreground">No work on the artist page yet.</p>
              {isOwnProfile && (
                <Button className="mt-4" onClick={onEditArtist}>Add a demo or a photo</Button>
              )}
            </div>
          )}
        </div>
      </TabsContent>

      <TabsContent value="events">
        <ProfileCalendar events={[]} isOwnProfile={isOwnProfile} />
      </TabsContent>

      <TabsContent value="resources">
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">My Resources</h3>
            {isOwnProfile && (
              <Button onClick={() => navigate('/create-resource')}>
                <Plus className="mr-2 h-4 w-4" />
                Create Resource
              </Button>
            )}
          </div>
          
          {loadingResources ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading resources...</p>
            </div>
          ) : resources.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {resources.map((resource) => (
                <Card key={resource.id} className="hover:shadow-lg transition-shadow cursor-pointer"
                      onClick={() => navigate(`/resources/${resource.id}`)}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{resource.name}</CardTitle>
                        <CardDescription className="mt-1">
                          {resource.type} {resource.subtype && `- ${resource.subtype}`}
                        </CardDescription>
                      </div>
                      {resource.image_url && (
                        <img 
                          src={resource.image_url} 
                          alt={resource.name}
                          className="h-16 w-16 object-cover rounded-lg ml-4"
                        />
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {resource.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                        {resource.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      {resource.location && (
                        <div className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {resource.location}
                        </div>
                      )}
                      {resource.size_sqft && (
                        <div className="flex items-center gap-1">
                          <Package className="h-4 w-4" />
                          {resource.size_sqft} sq ft
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 border rounded-lg bg-muted/20">
              <p className="text-muted-foreground">No resources to display yet</p>
              {isOwnProfile && (
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => navigate('/create-resource')}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create your first resource
                </Button>
              )}
            </div>
          )}
        </div>
      </TabsContent>

      <TabsContent value="connections">
        <div className="rounded-lg border bg-muted/20 px-4 py-12 text-center">
          <p className="text-muted-foreground">Follow lives on the artist pages, not on this account.</p>
          <Button className="mt-4" variant="outline" asChild>
            <Link to="/follow">Browse artists to follow</Link>
          </Button>
        </div>
      </TabsContent>

      {isOwnProfile && (
        <TabsContent value="settings" className="space-y-6">
          <AccountSettings
            fullName={profile.full_name || ""}
            username={profile.username || ""}
            bio={profile.bio || ""}
            artist={artist}
            onSave={onSaveAccount}
          />
          <LinkedAccounts />
        </TabsContent>
      )}
    </>
  );
};

export default ProfileTabsContent;

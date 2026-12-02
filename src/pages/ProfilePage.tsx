
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProfile } from '@/hooks/use-profile';
import { useAuth } from '@/hooks/use-auth';
import Layout from '@/components/layout/Layout';
import ProfileHeader from '@/components/profile/ProfileHeader';
import ProfileTabs from '@/components/profile/ProfileTabs';
import ProfileTabsContent from '@/components/profile/ProfileTabsContent';
import ArtistStudioSheet from '@/components/artists/ArtistStudioSheet';
import { Skeleton } from '@/components/ui/skeleton';

const ProfilePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");
  const [studioOpen, setStudioOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get("panel") === "artist") setStudioOpen(true);
  }, [searchParams]);

  const { profile, loading, updateProfile } = useProfile();

  if (loading) {
    return (
      <Layout>
      <div className="container mx-auto py-8 space-y-8">
        <div className="flex flex-col items-center space-y-4">
          <Skeleton className="h-24 w-24 rounded-full" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
      <div className="container mx-auto py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-500">Error</h1>
          <p className="text-muted-foreground">
            {user ? 'Failed to load profile' : 'Sign in to see your account.'}
          </p>
        </div>
      </div>
      </Layout>
    );
  }

  const isOwnProfile = user?.id === profile.id;

  return (
    <Layout>
    <div className="container mx-auto space-y-8 px-4 py-8">
      <ProfileHeader
        profile={profile}
        isOwnProfile={isOwnProfile}
        onEditProfile={() => setTab("settings")}
      />

      <ProfileTabs profile={profile} isOwnProfile={isOwnProfile} tab={tab} onTabChange={setTab}>
        <ProfileTabsContent
          profile={profile}
          isOwnProfile={isOwnProfile}
          onEditArtist={() => setStudioOpen(true)}
          onSaveAccount={updateProfile}
        />
      </ProfileTabs>
      {isOwnProfile && <ArtistStudioSheet open={studioOpen} onOpenChange={setStudioOpen} />}
    </div>
    </Layout>
  );
};

export default ProfilePage;

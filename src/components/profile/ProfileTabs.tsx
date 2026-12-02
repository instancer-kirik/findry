import React from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Profile } from '@/types/profile';
import { Settings } from 'lucide-react';

interface ProfileTabsProps {
  profile: Profile;
  children: React.ReactNode;
  isOwnProfile?: boolean;
  tab: string;
  onTabChange: (tab: string) => void;
}

const ProfileTabs: React.FC<ProfileTabsProps> = ({ children, isOwnProfile = false, tab, onTabChange }) => {
  return (
    <Tabs value={tab} onValueChange={onTabChange} className="w-full">
      <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="content">Content</TabsTrigger>
        <TabsTrigger value="events">Events</TabsTrigger>
        <TabsTrigger value="resources">Resources</TabsTrigger>
        <TabsTrigger value="connections">Connections</TabsTrigger>
        {isOwnProfile && (
          <TabsTrigger value="settings" className="flex items-center gap-1">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
        )}
      </TabsList>

      {children}
    </Tabs>
  );
};

export default ProfileTabs;

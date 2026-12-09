import React, { useState, useEffect } from "react";
import { Route, Routes, Link, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Index from "./pages/Index";
import About from "./pages/About";
import Dashboard from "./pages/Dashboard";
import Contact from "./pages/Contact";
import ProfilePage from "./pages/ProfilePage";
import ProfileSetup from "./pages/ProfileSetup";
import SignUp from "./pages/SignUp";
import Login from "./pages/Login";
import ResetPassword from "./pages/ResetPassword";
import Discover from "./pages/Discover";
import FollowArtists from "./pages/FollowArtists";
import ArtistProfile from "./pages/ArtistProfile";
import VenueDetail from "./pages/VenueDetail";
import BrandDetail from "./pages/BrandDetail";
import ResourceDetail from "./pages/ResourceDetail";
import ResourceIndexPage from "./pages/ResourceIndexPage";

import CreateResource from "./pages/CreateResource";
import CreateEvent from "./pages/CreateEvent";
import EventPhotoImport from "./pages/EventPhotoImport";
import EventDetail from "./pages/events/EventDetail";
import EditEvent from "./pages/events/EditEvent";
import EditProject from "./pages/EditProject";
import EventsUpcoming from "./pages/EventsUpcoming";
import EventsInterested from "./pages/EventsInterested";
import EventbriteCallback from "./pages/EventbriteCallback";
import EventbriteOrders from "./pages/EventbriteOrders";
import Communities from "./pages/Communities";
import CommunityDashboard from "./pages/CommunityDashboard";
import CommunityEvents from "./pages/CommunityEvents";
import Projects from "./pages/Projects";
import CreateProject from "./pages/CreateProject";
import ProjectDetail from "./pages/ProjectDetail";
import ProjectsShowcase from "./pages/ProjectsShowcase";
import Shops from "./pages/Shops";
import CreateShop from "./pages/CreateShop";
import Collaboration from "./pages/Collaboration";
import Chats from "./pages/Chats";
import MeetingScheduler from "./pages/MeetingScheduler";
import MeetingAvailabilityPage from "./pages/MeetingAvailabilityPage";
import Offers from "./pages/Offers";
import Items from "./pages/Items";
import NotFound from "./pages/NotFound";
import CoworkingBaltimore from "./pages/CoworkingBaltimore";
import HackerspaceTools from "./pages/HackerspaceTools";
import HackerspaceScan from "./pages/HackerspaceScan";

import { Toaster } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/use-auth";
import { Profile } from "@/types/profile";

import ShopDetail from "./pages/ShopDetail";
import ProductDetail from "./pages/ProductDetail";
import TandemXShop from "./pages/TandemXShop";
import ResourcerProfile from "./pages/ResourcerProfile";
import Grouper from "./pages/Grouper";
import GlossaryPage from "./pages/GlossaryPage";
import CreateGlossaryEntry from "./pages/CreateGlossaryEntry";
import GlossaryEntryDetail from "./pages/GlossaryEntryDetail";
import GlossaryExample from "./pages/GlossaryExample";
import TourPlanner from "./pages/TourPlanner";
import GearPacking from "./pages/GearPacking";
import VehicleBuildShowcase from "./pages/VehicleBuildShowcase";
import Roadmap from "./pages/Roadmap";
import PlatformComparison from "./pages/PlatformComparison";
import PublicLanding from "./pages/PublicLanding";
import RequestService from "./pages/RequestService";
import TravelLocations from "./pages/TravelLocations";
import ShoppingList from "./pages/ShoppingList";
import Tasks from "./pages/Tasks";
import Feed from "./pages/Feed";
import CreateHub from "./pages/CreateHub";
import AuthCallback from "./pages/AuthCallback";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import DataDeletion from "./pages/DataDeletion";
import InstagramDemo from "./pages/InstagramDemo";
import Garages from "./pages/Garages";
import CreateGarage from "./pages/CreateGarage";
import Admin from "./pages/Admin";
import Feedback from "./pages/Feedback";
import ShareViews from "./pages/ShareViews";
import ShareViewPublic from "./pages/ShareViewPublic";
import Lyrics from "./pages/Lyrics";
import Panels from "./pages/Panels";
import PanelDetail from "./pages/PanelDetail";
import PanelLive from "./pages/PanelLive";
import Threads from "./pages/Threads";
import ThreadDetail from "./pages/ThreadDetail";
import BotsPage from "./pages/Bots";
import Floorplans from "./pages/Floorplans";
import FloorplanEditorPage from "./pages/FloorplanEditorPage";
import FloorplanWalk from "./pages/FloorplanWalk";
import GameMatches from "./pages/GameMatches";
const queryClient = new QueryClient();

const App: React.FC = () => {
  const { session, user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (user) {
        console.log("Fetching profile for user:", user);
        setProfile({
          id: user.id,
          username:
            user.user_metadata.user_name ||
            user.email?.split("@")[0] ||
            "Unknown",
          full_name: user.user_metadata.full_name || "Full Name",
          avatar_url: user.user_metadata.avatar_url || "",
          bio: user.user_metadata.bio || "",
          created_at: "",
          updated_at: "",
          role_attributes: {},
          profile_types: [],
        });
      } else {
        setProfile(null);
      }
    };

    fetchProfile();
  }, [user, session]);

  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/about" element={<About />} />
        <Route path="/roadmap" element={<Roadmap />} />
        <Route path="/compare" element={<PlatformComparison />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/not-found" element={<NotFound />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/follow" element={<FollowArtists />} />
        <Route path="/items" element={<Items />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:projectId" element={<ProjectDetail />} />
        <Route
          path="/projects/:projectId/landing"
          element={<PublicLanding />}
        />
        <Route path="/projects/:projectId/edit" element={<EditProject />} />
        <Route path="/create-project" element={<CreateProject />} />
        <Route path="/projects/create" element={<CreateProject />} />
        <Route path="/discover/projects" element={<ProjectsShowcase />} />
        <Route path="/grouper" element={<Grouper />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/setup" element={<Navigate to="/profile?panel=artist" replace />} />
        <Route path="/profile/:id" element={<ProfilePage />} />
        <Route path="/profile-setup" element={<ProfileSetup />} />
        <Route path="/create-event" element={<CreateEvent />} />
        <Route path="/events/create" element={<CreateEvent />} />
        <Route path="/events/import-photo" element={<EventPhotoImport />} />
        <Route path="/events/edit/:eventId" element={<EditEvent />} />
        <Route path="/events/interested" element={<EventsInterested />} />
        <Route path="/events/upcoming" element={<EventsUpcoming />} />
        <Route path="/events/:eventId" element={<EventDetail />} />
        <Route path="/communities" element={<Communities />} />
        <Route path="/communities/:id" element={<CommunityDashboard />} />
        <Route path="/community-events" element={<CommunityEvents />} />
        <Route path="/collaboration" element={<Collaboration />} />
        <Route path="/offers" element={<Offers />} />
        <Route path="/tandemx-shop" element={<TandemXShop />} />
        <Route path="/shops" element={<Shops />} />
        <Route path="/shops/:shopId" element={<ShopDetail />} />
        <Route
          path="/shops/:shopId/products/:productId"
          element={<ProductDetail />}
        />
        <Route path="/create-shop" element={<CreateShop />} />
        <Route path="/shops/create" element={<CreateShop />} />
        <Route path="/eventbrite/callback" element={<EventbriteCallback />} />
        <Route path="/eventbrite/orders" element={<EventbriteOrders />} />
        <Route path="/brands/:brandId" element={<BrandDetail />} />
        <Route path="/venues/:venueId" element={<VenueDetail />} />
        <Route
          path="/knowledge"
          element={<Navigate to="/discover?type=glossary" replace />}
        />
        <Route path="/resources" element={<ResourceIndexPage />} />
        <Route path="/resources/:resourceId" element={<ResourceDetail />} />
        <Route
          path="/resources/create"
          element={<Navigate to="/create-resource" replace />}
        />
        <Route path="/create-resource" element={<CreateResource />} />
        <Route path="/chats" element={<Chats />} />
        <Route path="/meetings" element={<MeetingScheduler />} />
        <Route path="/meetings/availability/:token" element={<MeetingAvailabilityPage />} />
        <Route path="/meetings/:meetingId" element={<MeetingScheduler />} />
        <Route path="/artist/:artistId" element={<ArtistProfile />} />
        <Route
          path="/resourcer/:resourcerId"
          element={<ResourcerProfile />}
        />
        <Route path="/glossary" element={<GlossaryPage />} />
        <Route path="/glossary/create" element={<CreateGlossaryEntry />} />
        <Route path="/glossary/:entryId" element={<GlossaryEntryDetail />} />
        <Route path="/glossary-examples" element={<GlossaryExample />} />
        <Route path="/tour-planner" element={<TourPlanner />} />
        <Route path="/gear-packing" element={<GearPacking />} />
        <Route path="/submit" element={<ResourceIndexPage />} />
        <Route path="/requests" element={<Offers />} />
        <Route path="/request-service" element={<RequestService />} />
        <Route path="/travel-locations" element={<TravelLocations />} />
        <Route path="/shopping-list" element={<ShoppingList />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/feed" element={<Feed />} />
        <Route path="/create" element={<CreateHub />} />
        <Route path="/vehicle-build" element={<VehicleBuildShowcase />} />
        <Route path="/garages" element={<Garages />} />
        <Route path="/garages/create" element={<CreateGarage />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/data-deletion" element={<DataDeletion />} />
        <Route path="/instagram-demo" element={<InstagramDemo />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/feedback" element={<Feedback />} />
        <Route path="/share-views" element={<ShareViews />} />
        <Route path="/share/:shareKey" element={<ShareViewPublic />} />
        <Route path="/lyrics" element={<Lyrics />} />
        <Route path="/panels" element={<Panels />} />
        <Route path="/panels/:panelId" element={<PanelDetail />} />
        <Route path="/panels/:panelId/live" element={<PanelLive />} />
        <Route path="/threads" element={<Threads />} />
        <Route path="/threads/:threadId" element={<ThreadDetail />} />
        <Route path="/bots" element={<BotsPage />} />
        <Route path="/floorplans" element={<Floorplans />} />
        <Route path="/floorplans/:floorplanId" element={<FloorplanEditorPage />} />
        <Route path="/floorplans/:floorplanId/walk" element={<FloorplanWalk />} />
        <Route path="/matches" element={<GameMatches />} />
        <Route path="/spaces/baltimore" element={<CoworkingBaltimore />} />
        <Route path="/coworking" element={<CoworkingBaltimore />} />
        <Route path="/spaces/baltimore-hackerspace" element={<HackerspaceTools />} />
        <Route path="/spaces/baltimore-hackerspace/scan" element={<HackerspaceScan />} />
        <Route path="*" element={<Navigate to="/not-found" replace />} />
      </Routes>
    </QueryClientProvider>
  );
};

export default App;

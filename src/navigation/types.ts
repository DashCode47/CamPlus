import { Post } from '../features/posts/domain/entities/post.entity';
import { Product } from '../features/marketplace/domain/entities/product.entity';

export type RootStackParamList = {
  Onboarding: undefined;
  Auth: undefined;
  Main: undefined;
  Setup: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  home: undefined;
  profile: undefined;
  carreers: undefined;
  establishments: undefined;
  posts: undefined;
  benefits: undefined;
  rides: undefined;
  events: undefined;
  marketplace: undefined;
};

/** productId alone (shared link): the screen loads the product itself. */
export type PostDetailsParams = { postData?: Post; productData?: Product; productId?: string };

export type HomeStackParamList = {
  Feed: undefined;
  PostDetails: PostDetailsParams;
  CreatePost: undefined;
  BenefitStack: undefined;
  Profile: undefined;
  Jobs: undefined;
  Schedule: undefined;
  Confessions: undefined;
  Moderation: undefined;
  NotificationSettings: undefined;
};

export type RideStackParamList = {
  RidesList: { initialTab?: 'search' | 'offer' } | undefined;
  TripDetail: { tripId: string };
  CreateTrip: undefined;
  EditTrip: { tripId: string };
  MyTrips: undefined;
  RateDriver: { tripId: string };
  ManageTripRequests: { tripId: string };
};
export type ProfileStackParamList = {
  UserProfile: undefined;
  EditProfile: undefined;
  Settings: undefined;
}; 

export type PostStackParamList = {
  Feed: undefined;
  PostDetails: PostDetailsParams;
  CreatePost: undefined;
};

/** The two views of the Negocios tab. */
export type BusinessesSegment = 'benefits' | 'places';

export type BenefitsStackParamList = {
  // Route name kept for compatibility; the screen is the Negocios tab (BusinessesScreen).
  BenefitsList: { segment?: BusinessesSegment } | undefined;
  BenefitDetails: { data: any };
};

export type EventStackParamList = {
  /** tab: which view to open on (Eventos or Planes). */
  /** planId: open that plan's detail sheet (shared links). */
  EventsList: { tab?: 'eventos' | 'planes'; planId?: string } | undefined;
  EventDetail: { eventId: string };
  CreateEvent: undefined;
  CreatePlan: undefined;
  EditPlan: { planId: string };
  MyPlans: undefined;
  ManagePlanParticipants: { planId: string };
  PlanComments: { planId: string; planTitle?: string };
};

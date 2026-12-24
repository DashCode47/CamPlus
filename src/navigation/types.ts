import { Post } from '../features/posts/domain/entities/post.entity';
import { Event } from '../features/events/domain/entities/event.entity';
import { Product, ProductCategory } from '../features/marketplace/domain/entities/product.entity';

export type RootStackParamList = {
  Onboarding: undefined;
  Auth: undefined;
  Main: undefined;
  Setup: undefined;
};

/** Which legal text to show. */
export type LegalParams = { document: 'terms' | 'privacy' };

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: { email?: string } | undefined;
  Legal: LegalParams;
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

/** `category` preselects the form's category (e.g. 'HOUSING' from the Arriendos section). */
export type CreatePostParams = { category?: ProductCategory; /** Edit this listing instead of creating one. */ product?: Product } | undefined;

/** Which of the student's own listings to open on. */
export type MyListingsParams = { tab?: 'products' | 'events' } | undefined;

/** productId alone (shared link): the screen loads the product itself. */
export type PostDetailsParams = { postData?: Post; productData?: Product; productId?: string };

export type HomeStackParamList = {
  Feed: undefined;
  PostDetails: PostDetailsParams;
  CreatePost: CreatePostParams;
  MyListings: MyListingsParams;
  BenefitStack: undefined;
  Profile: undefined;
  Schedule: undefined;
  AcademicCalendar: undefined;
  NotificationSettings: undefined;
  BlockedPeople: undefined;
  Legal: LegalParams;
  DeleteAccount: undefined;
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
  CreatePost: CreatePostParams;
  MyListings: MyListingsParams;
};

/** The two views of the Negocios tab. */
export type BusinessesSegment = 'benefits' | 'places';

export type BenefitsStackParamList = {
  // Route name kept for compatibility; the screen is the Negocios tab (BusinessesScreen).
  BenefitsList: { segment?: BusinessesSegment } | undefined;
  BenefitDetails: { data: any };
};

/** The three views of the Comunidad tab. */
export type CommunityTab = 'eventos' | 'planes' | 'confesiones';

export type EventStackParamList = {
  /** tab: which view of Comunidad to open on. */
  /** planId: open that plan's detail sheet (shared links). */
  /** compose: open the confession composer (home card's "Confesar"). */
  EventsList: { tab?: CommunityTab; planId?: string; compose?: boolean } | undefined;
  Moderation: undefined;
  /** returnTab: opened from another tab; go back to it on close. */
  EventDetail: { eventId: string; returnTab?: string };
  /** event: edit it instead of creating one. */
  CreateEvent: { event?: Event; returnTab?: string } | undefined;
  EditPlan: { planId: string };
  MyPlans: undefined;
  MyEvents: undefined;
  ManagePlanParticipants: { planId: string };
  PlanComments: { planId: string; planTitle?: string };
};

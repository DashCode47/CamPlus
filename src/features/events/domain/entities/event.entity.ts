export enum EventCategory {
  ALL = 'ALL',
  SOCIAL = 'SOCIAL',
  ACADEMIC = 'ACADEMIC',
  PRIVATE = 'PRIVATE',
  SPORTS = 'SPORTS',
  OTHER = 'OTHER',
}

export interface EventCreator {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  career?: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  startTime: string;
  endTime: string | null;
  location: string;
  price: number;
  creatorId: string;
  imageUrl: string | null;
  isFeatured: boolean;
  /** Approved by a moderator; until then only its creator sees it. */
  isAccepted: boolean;
  ticketUrl: string | null;
  /** The source gives the day but no hour: never show one. */
  isAllDay: boolean;
  /** Website it was brought from. Null: a person created it. */
  sourceName: string | null;
  sourceUrl: string | null;
  createdAt: string;
  updatedAt: string;
  attendeesCount: number;
  isAttending: boolean;
  creator: EventCreator;
}

export interface Attendee {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  career: string;
  attendedAt: string;
}

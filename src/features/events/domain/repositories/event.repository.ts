import { Failure } from '../../../../core/errors/failure';
import { Either } from '../../../../core/utils/either';
import { Event, EventCategory, Attendee } from '../entities/event.entity';

export interface GetEventsParams {
  category?: EventCategory;
  startTime?: string;
  endTime?: string;
  location?: string;
  /** Only events that have not finished yet (ended ones stay out of the query). */
  upcoming?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateEventData {
  /** Chosen by the app when creating: the poster is drawn from it, so the preview is the real one. */
  id?: string;
  title: string;
  description: string;
  category: EventCategory;
  startTime: string;
  endTime?: string | null;
  location: string;
  price?: number;
  /** Without base64 it is the photo already saved. Null takes it off. */
  image?: { uri: string; base64?: string; type?: string; fileName?: string } | null;
}

export interface IEventRepository {
  getEvents(params?: GetEventsParams): Promise<Either<Failure, Event[]>>;
  getEventById(id: string): Promise<Either<Failure, Event>>;
  /** The signed-in user's own events that have not finished, soonest first. */
  getMyEvents(): Promise<Either<Failure, Event[]>>;
  createEvent(data: CreateEventData): Promise<Either<Failure, Event>>;
  updateEvent(id: string, data: Partial<CreateEventData>): Promise<Either<Failure, Event>>;
  deleteEvent(event: Event): Promise<Either<Failure, void>>;
  attendEvent(id: string): Promise<Either<Failure, void>>;
  cancelAttendance(id: string): Promise<Either<Failure, void>>;
  getEventAttendees(id: string, page?: number, limit?: number): Promise<Either<Failure, Attendee[]>>;
}

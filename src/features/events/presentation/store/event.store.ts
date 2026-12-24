import { create } from 'zustand';
import { Event, Attendee } from '../../domain/entities/event.entity';
import { EventRepositoryImpl } from '../../data/repositories/event.repository.impl';
import { GetEventsParams, CreateEventData } from '../../domain/repositories/event.repository';
import { AttendEventUseCase } from '../../domain/usecases/attend_event.usecase';
import { CancelAttendanceUseCase } from '../../domain/usecases/cancel_attendance.usecase';

const repository = new EventRepositoryImpl();
const attendEventUseCase = new AttendEventUseCase(repository);
const cancelAttendanceUseCase = new CancelAttendanceUseCase(repository);

interface EventState {
  events: Event[];
  /** The signed-in user's own events that have not finished. */
  myEvents: Event[];
  myEventsError: string | null;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchEvents: (params?: GetEventsParams) => Promise<void>;
  fetchMyEvents: () => Promise<void>;
  fetchEventById: (id: string) => Promise<Event | null>;
  createEvent: (data: CreateEventData) => Promise<boolean>;
  updateEvent: (id: string, data: Partial<CreateEventData>) => Promise<boolean>;
  deleteEvent: (event: Event) => Promise<boolean>;
  attendEvent: (id: string) => Promise<boolean>;
  cancelAttendance: (id: string) => Promise<boolean>;
  getEventAttendees: (id: string) => Promise<Attendee[]>;
}

export const useEventStore = create<EventState>((set, get) => ({
  events: [],
  myEvents: [],
  myEventsError: null,
  isLoading: false,
  error: null,

  fetchEvents: async (params) => {
    set({ isLoading: true, error: null });
    // Lists only events that are still on unless the caller says otherwise.
    const result = await repository.getEvents({ upcoming: true, ...params });
    result.fold(
      (failure) => set({ error: failure.message, isLoading: false }),
      (events) => set({ events, isLoading: false })
    );
  },

  fetchMyEvents: async () => {
    const result = await repository.getMyEvents();
    result.fold(
      failure => set({ myEventsError: failure.message }),
      myEvents => set({ myEvents, myEventsError: null }),
    );
  },

  fetchEventById: async (id) => {
    set({ isLoading: true, error: null });
    const result = await repository.getEventById(id);
    return result.fold(
      (failure) => {
        set({ error: failure.message, isLoading: false });
        return null;
      },
      (event) => {
        set({ isLoading: false });
        // Update specific event in list if it exists
        set((state) => ({
          events: state.events.map((e) => (e.id === event.id ? event : e)),
        }));
        return event;
      }
    );
  },

  createEvent: async (data) => {
    set({ isLoading: true, error: null });
    const result = await repository.createEvent(data);
    return result.fold(
      (failure) => {
        set({ error: failure.message, isLoading: false });
        return false;
      },
      (event) => {
        set((state) => ({
          events: [event, ...state.events],
          myEvents: [event, ...state.myEvents],
          isLoading: false,
        }));
        return true;
      }
    );
  },

  updateEvent: async (id, data) => {
    set({ isLoading: true, error: null });
    const result = await repository.updateEvent(id, data);
    return result.fold(
      (failure) => {
        set({ error: failure.message, isLoading: false });
        return false;
      },
      (event) => {
        set((state) => ({
          events: state.events.map((e) => (e.id === id ? event : e)),
          myEvents: state.myEvents.map((e) => (e.id === id ? event : e)),
          isLoading: false,
        }));
        return true;
      }
    );
  },

  deleteEvent: async (event) => {
    set({ isLoading: true, error: null });
    const result = await repository.deleteEvent(event);
    return result.fold(
      (failure) => {
        set({ error: failure.message, isLoading: false });
        return false;
      },
      () => {
        set((state) => ({
          events: state.events.filter((e) => e.id !== event.id),
          myEvents: state.myEvents.filter((e) => e.id !== event.id),
          isLoading: false,
        }));
        return true;
      }
    );
  },

  attendEvent: async (id) => {
    const result = await attendEventUseCase.execute(id);
    if (result.isRight()) {
      await get().fetchEventById(id);
      return true;
    }
    set({ error: result.value.message });
    return false;
  },

  cancelAttendance: async (id) => {
    const result = await cancelAttendanceUseCase.execute(id);
    if (result.isRight()) {
      await get().fetchEventById(id);
      return true;
    }
    set({ error: result.value.message });
    return false;
  },

  getEventAttendees: async (id) => {
    const result = await repository.getEventAttendees(id);
    return result.fold(
      () => [],
      (attendees) => attendees
    );
  },
}));

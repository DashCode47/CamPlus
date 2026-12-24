import { supabase } from '../../../../lib/supabase';
import { Either, left, right } from '../../../../core/utils/either';
import { Failure, ServerFailure } from '../../../../core/errors/failure';
import { Event, EventCategory, Attendee } from '../../domain/entities/event.entity';
import { IEventRepository, GetEventsParams, CreateEventData } from '../../domain/repositories/event.repository';
import { EventMapper } from '../mappers/event.mapper';
import { EventRow } from '../models/event.model';
import { storagePath } from '../../../../core/utils/storage-path';

export class EventRepositoryImpl implements IEventRepository {
  async getEvents(params?: GetEventsParams): Promise<Either<Failure, Event[]>> {
    try {
      let query = supabase
        .from('events')
        .select('*, profiles!creado_por(full_name, avatar_url, career)')
        .order('fecha_inicio', { ascending: true });

      if (params?.category && params.category !== EventCategory.ALL) {
        query = query.eq('categoria', params.category);
      }
      if (params?.startTime) {
        query = query.gte('fecha_inicio', params.startTime);
      }
      if (params?.endTime) {
        query = query.lte('fecha_fin', params.endTime);
      }
      // Both conditions are OR groups; PostgREST takes a single `or`, so they are
      // nested inside one and(...) instead of sending two.
      const groups: string[] = [];
      if (params?.upcoming) {
        // Ask the database for what's still on instead of filtering on the phone:
        // the page holds at most 50 rows, so past events would crowd out new ones.
        // An event with an end time counts until it ends; one without, for its whole day.
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        groups.push(
          `or(fecha_fin.gte."${now.toISOString()}",`
          + `and(fecha_fin.is.null,fecha_inicio.gte."${startOfToday.toISOString()}"))`,
        );
      }
      // Only events a moderator approved, plus the user's own so a new event
      // doesn't vanish for the person who created it while it waits for review.
      // Imported events hang from an administrator who didn't create them.
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id;
      groups.push(userId ? `or(is_acepted.is.true,and(creado_por.eq.${userId},source_name.is.null))` : 'is_acepted.is.true');
      query = query.or(`and(${groups.join(',')})`);
      if (params?.location?.trim()) {
        query = query.ilike('ubicacion', `%${params.location.trim()}%`);
      }
      
      const limit = Math.min(params?.limit ?? 50, 100);
      const page = Math.max(params?.page ?? 1, 1);
      query = query.range((page - 1) * limit, page * limit - 1);

      const { data: rows, error } = await query;
      if (error) return left(new ServerFailure(error.message));

      const eventsList = (rows ?? []) as EventRow[];
      const eventIds = eventsList.map((e) => e.id);
      
      const [counts, attendingSet] = await Promise.all([
        this.getAttendeesCountByEvent(eventIds),
        supabase.auth.getUser().then(({ data: { user } }) => this.getAttendingEventIds(user?.id ?? null)),
      ]);

      const events: Event[] = eventsList.map((row) =>
        EventMapper.toEntity(
          row,
          counts[row.id] ?? 0,
          attendingSet.has(row.id)
        )
      );

      return right(events);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async getEventById(id: string): Promise<Either<Failure, Event>> {
    try {
      const { data: row, error } = await supabase
        .from('events')
        .select('*, profiles!creado_por(full_name, avatar_url, career)')
        .eq('id', id)
        .single();
      
      if (error) return left(new ServerFailure(error.message));
      if (!row) return left(new ServerFailure('Event not found'));

      const [countResult, { data: { user } }] = await Promise.all([
        supabase.from('event_attendees').select('id', { count: 'exact', head: true }).eq('event_id', id),
        supabase.auth.getUser(),
      ]);
      
      const asistentesCount = countResult.count ?? 0;
      let isAttending = false;
      if (user?.id) {
        const { data: att } = await supabase
          .from('event_attendees')
          .select('id')
          .eq('event_id', id)
          .eq('user_id', user.id)
          .maybeSingle();
        isAttending = !!att;
      }

      const event = EventMapper.toEntity(row as EventRow, asistentesCount, isAttending);
      return right(event);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async getMyEvents(): Promise<Either<Failure, Event[]>> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return right([]);
      const { data, error } = await supabase
        .from('events')
        .select('*, profiles!creado_por(full_name, avatar_url, career)')
        .eq('creado_por', session.user.id)
        .is('source_name', null)
        .order('fecha_inicio', { ascending: true });
      if (error) return left(new ServerFailure(error.message));
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const rows = ((data ?? []) as EventRow[]).filter(row =>
        row.fecha_fin ? new Date(row.fecha_fin) >= now : new Date(row.fecha_inicio) >= startOfToday);
      const counts = await this.getAttendeesCountByEvent(rows.map(r => r.id));
      return right(rows.map(row => EventMapper.toEntity(row, counts[row.id] ?? 0, false)));
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async createEvent(data: CreateEventData): Promise<Either<Failure, Event>> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) return left(new ServerFailure('No authenticated user'));

      let imagen: string | null = null;
      if (data.image?.uri && data.image.base64) {
        try {
          const ext = (data.image.fileName?.split('.').pop()) || data.image.uri.split('.').pop() || 'jpg';
          const path = `${user.id}/events/${Date.now()}.${ext}`;
          const contentType = data.image.type || 'image/jpeg';
          const binary = atob(data.image.base64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          const { error: uploadError } = await supabase.storage
            .from('events')
            .upload(path, bytes, { contentType, upsert: true });
          // Publishing it without the photo they chose would surprise them.
          if (uploadError) return left(new ServerFailure('No se pudo subir la foto.'));
          imagen = supabase.storage.from('events').getPublicUrl(path).data.publicUrl;
        } catch (_) {
          return left(new ServerFailure('No se pudo subir la foto.'));
        }
      }

      const row = {
        ...(data.id ? { id: data.id } : null),
        nombre: data.title.trim(),
        descripcion: data.description.trim(),
        categoria: data.category,
        fecha_inicio: data.startTime,
        fecha_fin: data.endTime ?? null,
        ubicacion: data.location.trim(),
        precio: data.price ?? 0,
        creado_por: user.id,
        imagen,
      };

      const { data: inserted, error } = await supabase
        .from('events')
        .insert(row)
        .select('*, profiles!creado_por(full_name, avatar_url, career)')
        .single();
      
      if (error) return left(new ServerFailure(error.message));
      
      const event = EventMapper.toEntity(inserted as EventRow, 0, false);
      return right(event);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async updateEvent(id: string, data: Partial<CreateEventData>): Promise<Either<Failure, Event>> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) return left(new ServerFailure('No authenticated user'));

      const update: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (data.title !== undefined) update.nombre = data.title;
      if (data.description !== undefined) update.descripcion = data.description;
      if (data.category !== undefined) update.categoria = data.category;
      if (data.startTime !== undefined) update.fecha_inicio = data.startTime;
      if (data.endTime !== undefined) update.fecha_fin = data.endTime;
      if (data.location !== undefined) update.ubicacion = data.location;
      if (data.price !== undefined) update.precio = data.price;

      if (data.image?.uri && data.image.base64) {
        try {
          const ext = (data.image.fileName?.split('.').pop()) || data.image.uri.split('.').pop() || 'jpg';
          const path = `${user.id}/events/${id}_${Date.now()}.${ext}`;
          const contentType = data.image.type || 'image/jpeg';
          const binary = atob(data.image.base64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          const { error: uploadError } = await supabase.storage
            .from('events')
            .upload(path, bytes, { contentType, upsert: true });
          if (uploadError) return left(new ServerFailure('No se pudo subir la foto.'));
          update.imagen = supabase.storage.from('events').getPublicUrl(path).data.publicUrl;
        } catch (_) {
          return left(new ServerFailure('No se pudo subir la foto.'));
        }
      } else if (data.image === null) {
        update.imagen = null;
      }

      const { data: updated, error } = await supabase
        .from('events')
        .update(update)
        .eq('id', id)
        .eq('creado_por', user.id)
        .select('*, profiles!creado_por(full_name, avatar_url, career)')
        .single();
      
      if (error) return left(new ServerFailure(error.message));
      
      const [countResult] = await Promise.all([
        supabase.from('event_attendees').select('id', { count: 'exact', head: true }).eq('event_id', id),
      ]);
      const { data: att } = await supabase.from('event_attendees')
        .select('id')
        .eq('event_id', id)
        .eq('user_id', user.id)
        .maybeSingle();
        
      const event = EventMapper.toEntity(updated as EventRow, countResult.count ?? 0, !!att);
      return right(event);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async deleteEvent(event: Event): Promise<Either<Failure, void>> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) return left(new ServerFailure('No authenticated user'));
      
      const { data, error } = await supabase.from('events').delete().eq('id', event.id).eq('creado_por', user.id).select('id');
      if (error) return left(new ServerFailure(error.message));
      // Without permission the database deletes nothing and gives no error.
      if (!data?.length) return left(new ServerFailure('No se pudo eliminar'));
      const path = event.imageUrl ? storagePath(event.imageUrl, 'events') : null;
      // At worst a file stays behind; the event is already gone.
      if (path) await supabase.storage.from('events').remove([path]).catch(() => undefined);
      
      return right(undefined);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async attendEvent(id: string): Promise<Either<Failure, void>> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) return left(new ServerFailure('No authenticated user'));
      
      const { error } = await supabase.from('event_attendees').upsert(
        { event_id: id, user_id: user.id },
        { onConflict: 'event_id,user_id' }
      );
      if (error) return left(new ServerFailure(error.message));
      
      return right(undefined);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async cancelAttendance(id: string): Promise<Either<Failure, void>> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) return left(new ServerFailure('No authenticated user'));
      
      const { error } = await supabase.from('event_attendees')
        .delete()
        .eq('event_id', id)
        .eq('user_id', user.id);
        
      if (error) return left(new ServerFailure(error.message));
      
      return right(undefined);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async getEventAttendees(id: string, page: number = 1, limit: number = 20): Promise<Either<Failure, Attendee[]>> {
    try {
      const from = (page - 1) * limit;
      const { data: rows, error } = await supabase
        .from('event_attendees')
        .select('user_id, created_at, profiles!user_id(full_name, avatar_url, career)')
        .eq('event_id', id)
        .order('created_at', { ascending: false })
        .range(from, from + limit - 1);
      
      if (error) return left(new ServerFailure(error.message));

      const attendees: Attendee[] = (rows ?? []).map((r: any) => ({
        id: r.user_id,
        name: r.profiles?.full_name ?? '',
        email: '',
        avatarUrl: r.profiles?.avatar_url ?? null,
        career: r.profiles?.career ?? '',
        attendedAt: r.created_at,
      }));

      return right(attendees);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  private async getAttendeesCountByEvent(eventIds: string[]): Promise<Record<string, number>> {
    if (eventIds.length === 0) return {};
    const { data, error } = await supabase
      .from('event_attendees')
      .select('event_id')
      .in('event_id', eventIds);
    if (error) return {};
    const counts: Record<string, number> = {};
    for (const row of data ?? []) {
      counts[row.event_id] = (counts[row.event_id] ?? 0) + 1;
    }
    return counts;
  }

  private async getAttendingEventIds(userId: string | null): Promise<Set<string>> {
    if (!userId) return new Set();
    const { data, error } = await supabase
      .from('event_attendees')
      .select('event_id')
      .eq('user_id', userId);
    if (error) return new Set();
    return new Set((data ?? []).map((r) => r.event_id));
  }
}

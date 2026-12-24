import { supabase } from '../../lib/supabase';
import { showDialog } from '../../components/Dialog';
import { useEventStore } from '../events/presentation/store/event.store';
import { usePlanStore } from '../events/presentation/store/plan.store';
import { useMarketplaceStore } from '../marketplace/presentation/store/marketplace.store';
import { useTripStore } from '../trips/presentation/store/trip.store';

export interface Person {
  id: string;
  name?: string | null;
}

export interface BlockedPerson {
  id: string;
  name: string;
  avatarUrl: string | null;
  career: string;
}

const OFFLINE = 'Revisa tu conexión e intenta de nuevo.';

/** "María José Pérez" → "María": enough for a button. */
export const firstName = (name?: string | null) => (name || '').trim().split(/\s+/)[0] || 'esta persona';

/** The database decides what each person sees, so the open lists only need to load again. */
const reloadLists = () => {
  useEventStore.getState().fetchEvents();
  usePlanStore.getState().fetchPlans();
  useTripStore.getState().fetchTrips();
  useMarketplaceStore.getState().reloadProducts();
};

/** Null when it worked; otherwise what to tell the student. */
const blockPerson = async (id: string): Promise<string | null> => {
  try {
    const { error } = await supabase.rpc('block_user', { p_user: id });
    // P0001: the function's own messages, already written for the student.
    if (error) {return error.code === 'P0001' ? error.message : OFFLINE;}
    reloadLists();
    return null;
  } catch {
    return OFFLINE;
  }
};

/** Asks first, then blocks. Inside a <Modal>, that Modal needs its own DialogHost. */
export const askToBlock = (person: Person, onBlocked?: () => void) => {
  const name = firstName(person.name);
  showDialog(
    `¿Bloquear a ${name}?`,
    'Dejarán de ver los anuncios, eventos, planes, viajes y comentarios del otro. Si ya van juntos a un plan o viaje, ese se sigue viendo. No le avisaremos. Puedes deshacerlo en tu perfil.',
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Bloquear',
        style: 'destructive',
        onPress: async () => {
          const problem = await blockPerson(person.id);
          if (problem) {showDialog('No se pudo bloquear', problem);}
          else {onBlocked?.();}
        },
      },
    ],
  );
};

/** Throws when it can't load. */
export const fetchBlockedPeople = async (): Promise<BlockedPerson[]> => {
  const { data, error } = await supabase
    .from('user_blocks')
    .select('blocked_id, person:profiles!user_blocks_blocked_id_fkey(full_name, avatar_url, career)')
    .order('created_at', { ascending: false });
  if (error) {throw error;}
  return (data ?? []).map((row: any) => ({
    id: row.blocked_id,
    name: row.person?.full_name || 'Estudiante',
    avatarUrl: row.person?.avatar_url ?? null,
    career: row.person?.career ?? '',
  }));
};

export const unblockPerson = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase.from('user_blocks').delete().eq('blocked_id', id);
    if (error) {return false;}
    reloadLists();
    return true;
  } catch {
    return false;
  }
};

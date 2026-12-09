import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase, unwrap, logAction } from '../lib/supabase';
import { fetchProfiles, type MiniProfile } from '../lib/profiles';
import { PLAN_CATEGORIES, formatDate, timeAgo } from '../lib/format';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Modal,
  PageHeader,
  SearchInput,
  Spinner,
  Table,
  Tabs,
  Td,
  useAction,
  useConfirm,
  useLoader,
} from '../components/ui';

type Plan = {
  id: string;
  creator_id: string;
  title: string;
  description: string | null;
  category: string;
  date: string;
  start_time: string;
  location_name: string | null;
  max_participants: number | null;
  status: 'ACTIVE' | 'CANCELLED' | 'FINISHED';
  requires_approval: boolean;
  created_at: string;
  participants: { count: number }[];
};

type Message = { id: string; sender_id: string; message: string; message_type: string; created_at: string };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

async function load() {
  const plans = unwrap(
    await supabase
      .from('plans')
      .select('*, participants:plan_participants(count)')
      .order('date', { ascending: false })
      .order('start_time', { ascending: false })
      .limit(500),
  ) as Plan[];
  const creators = await fetchProfiles(plans.map((p) => p.creator_id));
  return { plans, creators };
}

export default function Plans() {
  const data = useLoader(load);
  const [view, setView] = useState<'UPCOMING' | 'PAST' | 'CANCELLED'>('UPCOMING');
  const [search, setSearch] = useState('');
  const [chat, setChat] = useState<Plan | null>(null);
  const { run } = useAction();
  const confirm = useConfirm();

  const all = data.data?.plans ?? [];
  const creators: Record<string, MiniProfile> = data.data?.creators ?? {};
  const t = today();

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const match = (p: Plan) => !q || p.title.toLowerCase().includes(q) || creators[p.creator_id]?.full_name?.toLowerCase().includes(q);
    return {
      UPCOMING: all.filter((p) => p.status === 'ACTIVE' && p.date >= t && match(p)).reverse(),
      PAST: all.filter((p) => p.status !== 'CANCELLED' && (p.date < t || p.status === 'FINISHED') && match(p)),
      CANCELLED: all.filter((p) => p.status === 'CANCELLED' && match(p)),
    };
  }, [all, creators, search, t]);

  const cancel = async (p: Plan) => {
    if (!(await confirm({ title: 'Cancelar plan', body: `${p.title}. Deja de verse en el feed.`, confirmText: 'Cancelar plan', danger: true }))) return;
    if (
      await run(async () => {
        unwrap(await supabase.from('plans').update({ status: 'CANCELLED' }).eq('id', p.id));
        await logAction('CANCEL', 'PLAN', p.id, { title: p.title });
      }, 'Plan cancelado.')
    )
      data.reload();
  };

  const remove = async (p: Plan) => {
    if (!(await confirm({ title: 'Borrar plan', body: `${p.title}. Se borran participantes y chat.`, confirmText: 'Borrar', danger: true }))) return;
    if (
      await run(async () => {
        unwrap(await supabase.from('plans').delete().eq('id', p.id));
        await logAction('DELETE', 'PLAN', p.id, { title: p.title });
      }, 'Plan borrado.')
    )
      data.reload();
  };

  const list = groups[view];

  return (
    <>
      <PageHeader
        title="Planes"
        subtitle="Planes que arman los estudiantes. Puedes cancelarlos y revisar su chat."
        actions={<SearchInput value={search} onChange={setSearch} placeholder="Plan u organizador" />}
      />
      <div className="mb-4">
        <Tabs
          value={view}
          onChange={setView}
          options={[
            { value: 'UPCOMING', label: 'Próximos', count: data.data ? groups.UPCOMING.length : null },
            { value: 'PAST', label: 'Pasados', count: data.data ? groups.PAST.length : null },
            { value: 'CANCELLED', label: 'Cancelados', count: data.data ? groups.CANCELLED.length : null },
          ]}
        />
      </div>
      <Card>
        {data.error ? (
          <div className="p-4"><ErrorBox error={data.error} onRetry={data.reload} /></div>
        ) : !data.data ? (
          <div className="px-4"><Spinner /></div>
        ) : list.length === 0 ? (
          <Empty>No hay planes aquí.</Empty>
        ) : (
          <Table head={['Plan', 'Cuándo', 'Organiza', 'Gente', '']}>
            {list.map((p) => (
              <tr key={p.id} className="hover:bg-stone-50">
                <Td>
                  <div className="font-medium">{p.title}</div>
                  <div className="text-xs text-stone-500">
                    {PLAN_CATEGORIES[p.category] ?? p.category}
                    {p.location_name ? ` · ${p.location_name}` : ''}
                    {p.requires_approval ? ' · con aprobación' : ''}
                  </div>
                </Td>
                <Td className="whitespace-nowrap text-stone-600">
                  {formatDate(p.date, false)} · {p.start_time?.slice(0, 5)}
                </Td>
                <Td>
                  <Link to={`/usuarios/${p.creator_id}`} className="text-stone-700 hover:underline">
                    {creators[p.creator_id]?.full_name || 'Ver usuario'}
                  </Link>
                </Td>
                <Td className="tabular-nums text-stone-600">
                  {p.participants?.[0]?.count ?? 0}
                  {p.max_participants ? ` / ${p.max_participants}` : ''}
                </Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    {p.status === 'CANCELLED' && <Badge>Cancelado</Badge>}
                    <Button size="sm" variant="ghost" onClick={() => setChat(p)}>Ver chat</Button>
                    {p.status === 'ACTIVE' && view === 'UPCOMING' && (
                      <Button size="sm" variant="ghost" onClick={() => cancel(p)}>Cancelar</Button>
                    )}
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(p)}>Borrar</Button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {chat && <ChatDialog plan={chat} onClose={() => setChat(null)} />}
    </>
  );
}

function ChatDialog({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const chat = useLoader(async () => {
    const messages = unwrap(
      await supabase
        .from('plan_chat_messages')
        .select('id, sender_id, message, message_type, created_at')
        .eq('plan_id', plan.id)
        .order('created_at', { ascending: true })
        .limit(500),
    ) as Message[];
    const senders = await fetchProfiles(messages.map((m) => m.sender_id));
    return { messages, senders };
  }, [plan.id]);
  const { run } = useAction();
  const confirm = useConfirm();

  const remove = async (m: Message) => {
    if (!(await confirm({ title: 'Borrar mensaje', body: m.message, confirmText: 'Borrar', danger: true }))) return;
    if (
      await run(async () => {
        unwrap(await supabase.from('plan_chat_messages').delete().eq('id', m.id));
        await logAction('DELETE', 'PLAN_MESSAGE', m.id, { plan_id: plan.id, sender_id: m.sender_id, message: m.message });
      }, 'Mensaje borrado.')
    )
      chat.reload();
  };

  return (
    <Modal open wide title={`Chat · ${plan.title}`} onClose={onClose}>
      {chat.error ? (
        <ErrorBox error={chat.error} onRetry={chat.reload} />
      ) : !chat.data ? (
        <Spinner />
      ) : chat.data.messages.length === 0 ? (
        <Empty>Sin mensajes.</Empty>
      ) : (
        <ul className="max-h-[60vh] space-y-3 overflow-y-auto">
          {chat.data.messages.map((m) =>
            m.message_type === 'SYSTEM' ? (
              <li key={m.id} className="text-center text-xs text-stone-400">{m.message}</li>
            ) : (
              <li key={m.id} className="group flex gap-2">
                <Avatar src={chat.data!.senders[m.sender_id]?.avatar_url} name={chat.data!.senders[m.sender_id]?.full_name} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-stone-500">
                    <Link to={`/usuarios/${m.sender_id}`} className="font-medium text-stone-800 hover:underline">
                      {chat.data!.senders[m.sender_id]?.full_name || 'Usuario'}
                    </Link>{' '}
                    · {timeAgo(m.created_at)}
                  </div>
                  <div className="whitespace-pre-line text-sm">{m.message}</div>
                </div>
                <Button size="sm" variant="ghost" className="text-red-600 opacity-0 group-hover:opacity-100 focus:opacity-100" onClick={() => remove(m)}>
                  Borrar
                </Button>
              </li>
            ),
          )}
        </ul>
      )}
    </Modal>
  );
}

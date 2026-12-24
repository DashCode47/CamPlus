import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase, unwrap, logAction } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { EVENT_CATEGORIES, formatDate, fromLocalInput, money, toLocalInput } from '../lib/format';
import {
  Badge,
  Button,
  Card,
  Check,
  Empty,
  ErrorBox,
  Field,
  ImageField,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  Spinner,
  Table,
  Tabs,
  Td,
  Textarea,
  Thumb,
  useAction,
  useConfirm,
  useLoader,
} from '../components/ui';

type EventRow = {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  fecha_inicio: string;
  fecha_fin: string | null;
  ubicacion: string;
  precio: number | null;
  creado_por: string;
  imagen: string | null;
  is_acepted: boolean | null;
  is_featured: boolean | null;
  ticket_url: string | null;
  is_all_day: boolean;
  source_name: string | null;
  source_url: string | null;
  created_at: string;
  profiles?: { full_name: string | null } | null;
  attendees?: { count: number }[];
};

type View = 'PENDING' | 'UPCOMING' | 'PAST';

async function loadEvents(): Promise<EventRow[]> {
  const res = await supabase
    .from('events')
    .select('*, profiles:creado_por(full_name), attendees:event_attendees(count)')
    .order('fecha_inicio', { ascending: true })
    .limit(500);
  if (res.error && /relationship|profiles/i.test(res.error.message)) {
    // Fallback if the profiles foreign key is missing.
    return unwrap(await supabase.from('events').select('*').order('fecha_inicio', { ascending: true }).limit(500)) as EventRow[];
  }
  return unwrap(res) as EventRow[];
}

const ended = (e: EventRow) => new Date(e.fecha_fin ?? e.fecha_inicio).getTime() < Date.now();

export default function Events() {
  const events = useLoader(loadEvents);
  const [view, setView] = useState<View>('PENDING');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<EventRow> | null>(null);
  const confirm = useConfirm();
  const { run } = useAction();

  const groups = useMemo(() => {
    const all = events.data ?? [];
    const q = search.trim().toLowerCase();
    const match = (e: EventRow) =>
      !q || e.nombre.toLowerCase().includes(q) || e.ubicacion?.toLowerCase().includes(q) || e.profiles?.full_name?.toLowerCase().includes(q);
    return {
      PENDING: all.filter((e) => !e.is_acepted && !ended(e) && match(e)),
      UPCOMING: all.filter((e) => e.is_acepted && !ended(e) && match(e)),
      PAST: all.filter((e) => ended(e) && match(e)).reverse(),
    };
  }, [events.data, search]);

  const update = async (e: EventRow, patch: Partial<EventRow>, action: string, okText: string) => {
    const ok = await run(async () => {
      unwrap(await supabase.from('events').update(patch).eq('id', e.id));
      await logAction(action, 'EVENT', e.id, { nombre: e.nombre });
    }, okText);
    if (ok) events.reload();
  };

  const remove = async (e: EventRow) => {
    const ok = await confirm({
      title: 'Borrar evento',
      body: (
        <>
          Se borra <b>{e.nombre}</b> y la lista de asistentes. No se puede deshacer. Si solo quieres que no se vea, quita
          la aprobación.
        </>
      ),
      confirmText: 'Borrar',
      danger: true,
    });
    if (!ok) return;
    const done = await run(async () => {
      unwrap(await supabase.from('events').delete().eq('id', e.id));
      await logAction('DELETE', 'EVENT', e.id, { nombre: e.nombre });
    }, 'Evento borrado.');
    if (done) events.reload();
  };

  const list = groups[view];

  return (
    <>
      <PageHeader
        title="Eventos"
        subtitle="Los que crean los estudiantes y los que llegan cada día de la web de la ESPE no se ven en la app hasta que los apruebas."
        actions={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Buscar evento" />
            <Button variant="primary" onClick={() => setEditing({ categoria: 'SOCIAL', is_acepted: true, precio: 0 })}>
              + Nuevo evento
            </Button>
          </>
        }
      />
      <div className="mb-4">
        <Tabs
          value={view}
          onChange={setView}
          options={[
            { value: 'PENDING', label: 'Por aprobar', count: events.data ? groups.PENDING.length : null },
            { value: 'UPCOMING', label: 'Publicados', count: events.data ? groups.UPCOMING.length : null },
            { value: 'PAST', label: 'Pasados', count: events.data ? groups.PAST.length : null },
          ]}
        />
      </div>
      <Card>
        {events.error ? (
          <div className="p-4"><ErrorBox error={events.error} onRetry={events.reload} /></div>
        ) : !events.data ? (
          <div className="px-4"><Spinner /></div>
        ) : list.length === 0 ? (
          <Empty>{view === 'PENDING' ? 'No hay eventos esperando aprobación. 🎉' : 'No hay eventos aquí.'}</Empty>
        ) : (
          <Table head={['Evento', 'Fecha', 'Organiza', 'Asistentes', 'Estado', '']}>
            {list.map((e) => (
              <tr key={e.id} className="hover:bg-stone-50">
                <Td>
                  <div className="flex gap-3">
                    <Thumb src={e.imagen} />
                    <div className="min-w-0">
                      <button onClick={() => setEditing(e)} className="text-left font-medium hover:underline">
                        {e.nombre}
                      </button>
                      <div className="text-xs text-stone-500">
                        {EVENT_CATEGORIES[e.categoria] ?? e.categoria} · {e.ubicacion} · {money(e.precio)}
                      </div>
                      {view === 'PENDING' && (
                        <p className="mt-1 line-clamp-2 max-w-md text-xs text-stone-600">{e.descripcion}</p>
                      )}
                    </div>
                  </div>
                </Td>
                <Td className="whitespace-nowrap text-stone-600">
                  {formatDate(e.fecha_inicio, !e.is_all_day)}
                  {e.is_all_day && (
                    <div className="text-xs text-stone-500">
                      {e.fecha_fin && formatDate(e.fecha_fin, false) !== formatDate(e.fecha_inicio, false)
                        ? `al ${formatDate(e.fecha_fin, false)}`
                        : 'Sin hora'}
                    </div>
                  )}
                </Td>
                <Td>
                  {e.source_name ? (
                    /^https?:\/\//.test(e.source_url ?? '') ? (
                      <a href={e.source_url!} target="_blank" rel="noreferrer" className="text-stone-700 underline">
                        {e.source_name}
                      </a>
                    ) : (
                      e.source_name
                    )
                  ) : (
                    <Link to={`/usuarios/${e.creado_por}`} className="text-stone-700 hover:underline">
                      {e.profiles?.full_name || 'Ver usuario'}
                    </Link>
                  )}
                </Td>
                <Td className="tabular-nums text-stone-600">{e.attendees?.[0]?.count ?? '—'}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    {e.is_acepted ? <Badge tone="green">Aprobado</Badge> : <Badge tone="amber">En revisión</Badge>}
                    {e.is_featured && <Badge tone="gold">Destacado</Badge>}
                  </div>
                </Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    {!e.is_acepted ? (
                      <Button size="sm" variant="primary" onClick={() => update(e, { is_acepted: true }, 'APPROVE', 'Evento aprobado.')}>
                        Aprobar
                      </Button>
                    ) : (
                      !ended(e) && (
                        <Button size="sm" variant="ghost" onClick={() => update(e, { is_acepted: false }, 'UNAPPROVE', 'Evento oculto.')}>
                          Ocultar
                        </Button>
                      )
                    )}
                    {e.is_acepted && !ended(e) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          update(e, { is_featured: !e.is_featured }, e.is_featured ? 'UNFEATURE' : 'FEATURE', e.is_featured ? 'Ya no está destacado.' : 'Evento destacado.')
                        }
                      >
                        {e.is_featured ? 'Quitar destacado' : 'Destacar'}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setEditing(e)}>Editar</Button>
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(e)}>Borrar</Button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {editing && <EventForm initial={editing} onClose={() => setEditing(null)} onSaved={events.reload} />}
    </>
  );
}

function EventForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: Partial<EventRow>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { session } = useAuth();
  const [f, setF] = useState({
    nombre: initial.nombre ?? '',
    descripcion: initial.descripcion ?? '',
    categoria: initial.categoria ?? 'SOCIAL',
    fecha_inicio: toLocalInput(initial.fecha_inicio),
    fecha_fin: toLocalInput(initial.fecha_fin),
    ubicacion: initial.ubicacion ?? '',
    precio: String(initial.precio ?? 0),
    imagen: initial.imagen ?? '',
    ticket_url: initial.ticket_url ?? '',
    is_all_day: initial.is_all_day ?? false,
    is_acepted: initial.is_acepted ?? false,
    is_featured: initial.is_featured ?? false,
  });
  const set = (k: keyof typeof f, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  const { run, busy } = useAction();
  const isNew = !initial.id;

  const save = async () => {
    const payload = {
      nombre: f.nombre.trim(),
      descripcion: f.descripcion.trim(),
      categoria: f.categoria,
      fecha_inicio: fromLocalInput(f.fecha_inicio),
      fecha_fin: fromLocalInput(f.fecha_fin),
      ubicacion: f.ubicacion.trim(),
      precio: Number(f.precio) || 0,
      imagen: f.imagen.trim() || null,
      ticket_url: f.ticket_url.trim() || null,
      is_all_day: f.is_all_day,
      is_acepted: f.is_acepted,
      is_featured: f.is_featured,
    };
    if (!payload.nombre || !payload.descripcion || !payload.fecha_inicio || !payload.ubicacion) {
      throw new Error('Completa nombre, descripción, fecha de inicio y lugar.');
    }
    if (payload.fecha_fin && payload.fecha_fin < payload.fecha_inicio) {
      throw new Error('La fecha de fin es anterior al inicio.');
    }
    if (isNew) {
      const row = unwrap(
        await supabase.from('events').insert({ ...payload, creado_por: session!.user.id }).select('id').single(),
      ) as { id: string };
      await logAction('CREATE', 'EVENT', row.id, { nombre: payload.nombre });
    } else {
      unwrap(await supabase.from('events').update(payload).eq('id', initial.id!));
      await logAction('EDIT', 'EVENT', initial.id, { nombre: payload.nombre });
    }
  };

  return (
    <Modal
      open
      wide
      title={isNew ? 'Nuevo evento' : 'Editar evento'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="primary"
            disabled={busy}
            onClick={async () => {
              if (await run(save, isNew ? 'Evento creado.' : 'Cambios guardados.')) {
                onSaved();
                onClose();
              }
            }}
          >
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" className="sm:col-span-2">
          <Input value={f.nombre} onChange={(e) => set('nombre', e.target.value)} />
        </Field>
        <Field label="Descripción" className="sm:col-span-2">
          <Textarea value={f.descripcion} onChange={(e) => set('descripcion', e.target.value)} />
        </Field>
        <Field label="Categoría">
          <Select value={f.categoria} onChange={(e) => set('categoria', e.target.value)}>
            {Object.entries(EVENT_CATEGORIES).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </Select>
        </Field>
        <Field label="Lugar">
          <Input value={f.ubicacion} onChange={(e) => set('ubicacion', e.target.value)} />
        </Field>
        <Field label="Inicio">
          <Input type="datetime-local" value={f.fecha_inicio} onChange={(e) => set('fecha_inicio', e.target.value)} />
        </Field>
        <Field label="Fin (opcional)">
          <Input type="datetime-local" value={f.fecha_fin} onChange={(e) => set('fecha_fin', e.target.value)} />
        </Field>
        <Field label="Precio (USD)" hint="0 = gratis">
          <Input type="number" min="0" step="0.5" value={f.precio} onChange={(e) => set('precio', e.target.value)} />
        </Field>
        <Field label="Enlace de entradas (opcional)">
          <Input type="url" value={f.ticket_url} onChange={(e) => set('ticket_url', e.target.value)} placeholder="https://…" />
        </Field>
        <div className="sm:col-span-2">
          <ImageField label="Imagen" value={f.imagen} onChange={(v) => set('imagen', v)} folder="events" />
        </div>
        <div className="flex flex-wrap gap-6 sm:col-span-2">
          <Check label="Sin hora confirmada" hint="La app muestra solo el día. Quítalo al poner la hora." checked={f.is_all_day} onChange={(v) => set('is_all_day', v)} />
          <Check label="Aprobado" hint="Visible para todos en la app." checked={f.is_acepted} onChange={(v) => set('is_acepted', v)} />
          <Check label="Destacado" hint="Sale primero, con insignia." checked={f.is_featured} onChange={(v) => set('is_featured', v)} />
        </div>
      </div>
    </Modal>
  );
}

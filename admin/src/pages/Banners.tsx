import { useState } from 'react';
import { supabase, unwrap, logAction } from '../lib/supabase';
import { formatDate, fromLocalInput, isActiveWindow, toLocalInput } from '../lib/format';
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
  Spinner,
  Textarea,
  useAction,
  useConfirm,
  useLoader,
} from '../components/ui';

type Banner = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  sponsorName: string | null;
  linkUrl: string | null;
  startsAt: string | null;
  endsAt: string | null;
  priority: number;
  createdAt: string;
};

const state = (b: Banner) => {
  if (!b.isActive) return { label: 'Apagado', tone: 'gray' as const };
  if (b.endsAt && new Date(b.endsAt).getTime() <= Date.now()) return { label: 'Terminó', tone: 'amber' as const };
  if (b.startsAt && new Date(b.startsAt).getTime() > Date.now()) return { label: 'Programado', tone: 'blue' as const };
  return { label: 'Al aire', tone: 'green' as const };
};

export default function Banners() {
  const banners = useLoader(async () =>
    unwrap(
      await supabase.from('banner').select('*').order('priority', { ascending: false }).order('createdAt', { ascending: false }),
    ) as Banner[],
  );
  const [editing, setEditing] = useState<Partial<Banner> | null>(null);
  const { run } = useAction();
  const confirm = useConfirm();

  const toggle = async (b: Banner) => {
    if (
      await run(async () => {
        unwrap(await supabase.from('banner').update({ isActive: !b.isActive }).eq('id', b.id));
        await logAction(b.isActive ? 'DISABLE' : 'ENABLE', 'BANNER', b.id, { title: b.title });
      }, b.isActive ? 'Banner apagado.' : 'Banner encendido.')
    )
      banners.reload();
  };

  const remove = async (b: Banner) => {
    if (!(await confirm({ title: 'Borrar banner', body: b.title, confirmText: 'Borrar', danger: true }))) return;
    if (
      await run(async () => {
        unwrap(await supabase.from('banner').delete().eq('id', b.id));
        await logAction('DELETE', 'BANNER', b.id, { title: b.title });
      }, 'Banner borrado.')
    )
      banners.reload();
  };

  return (
    <>
      <PageHeader
        title="Banners"
        subtitle="Carrusel del Home. Sale primero el de mayor prioridad."
        actions={<Button variant="primary" onClick={() => setEditing({ isActive: true, priority: 0 })}>+ Nuevo banner</Button>}
      />
      {banners.error ? (
        <ErrorBox error={banners.error} onRetry={banners.reload} />
      ) : !banners.data ? (
        <Spinner />
      ) : banners.data.length === 0 ? (
        <Card><Empty>No hay banners.</Empty></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {banners.data.map((b) => {
            const st = state(b);
            return (
              <Card key={b.id} className="overflow-hidden">
                <img src={b.imageUrl} alt="" className="aspect-[16/7] w-full bg-stone-100 object-cover" loading="lazy" />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{b.title}</div>
                      <div className="truncate text-xs text-stone-500">{b.sponsorName || 'Sin patrocinador'}</div>
                    </div>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </div>
                  <div className="mt-2 text-xs text-stone-500">
                    {b.startsAt || b.endsAt
                      ? `${b.startsAt ? formatDate(b.startsAt, false) : 'Ya'} → ${b.endsAt ? formatDate(b.endsAt, false) : 'sin fin'}`
                      : 'Sin fechas'}{' '}
                    · prioridad {b.priority}
                  </div>
                  <div className="mt-3 flex gap-1">
                    <Button size="sm" onClick={() => setEditing(b)}>Editar</Button>
                    <Button size="sm" variant="ghost" onClick={() => toggle(b)}>{b.isActive ? 'Apagar' : 'Encender'}</Button>
                    <Button size="sm" variant="ghost" className="ml-auto text-red-600" onClick={() => remove(b)}>Borrar</Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      {editing && <BannerForm initial={editing} onClose={() => setEditing(null)} onSaved={banners.reload} />}
    </>
  );
}

function BannerForm({ initial, onClose, onSaved }: { initial: Partial<Banner>; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    title: initial.title ?? '',
    description: initial.description ?? '',
    imageUrl: initial.imageUrl ?? '',
    sponsorName: initial.sponsorName ?? '',
    linkUrl: initial.linkUrl ?? '',
    startsAt: toLocalInput(initial.startsAt),
    endsAt: toLocalInput(initial.endsAt),
    priority: String(initial.priority ?? 0),
    isActive: initial.isActive ?? true,
  });
  const set = (k: keyof typeof f, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  const { run, busy } = useAction();

  const save = async () => {
    const payload = {
      title: f.title.trim(),
      description: f.description.trim(),
      imageUrl: f.imageUrl.trim(),
      sponsorName: f.sponsorName.trim() || null,
      linkUrl: f.linkUrl.trim() || null,
      startsAt: fromLocalInput(f.startsAt),
      endsAt: fromLocalInput(f.endsAt),
      priority: Number(f.priority) || 0,
      isActive: f.isActive,
    };
    if (!payload.title || !payload.description || !payload.imageUrl) throw new Error('Completa título, descripción e imagen.');
    if (payload.startsAt && payload.endsAt && payload.endsAt <= payload.startsAt) throw new Error('El fin debe ser posterior al inicio.');
    if (initial.id) {
      unwrap(await supabase.from('banner').update(payload).eq('id', initial.id));
      await logAction('EDIT', 'BANNER', initial.id, { title: payload.title });
    } else {
      const row = unwrap(await supabase.from('banner').insert(payload).select('id').single()) as { id: string };
      await logAction('CREATE', 'BANNER', row.id, { title: payload.title, sponsor: payload.sponsorName });
    }
  };

  const live = f.isActive && isActiveWindow(fromLocalInput(f.startsAt), fromLocalInput(f.endsAt));

  return (
    <Modal
      open
      wide
      title={initial.id ? 'Editar banner' : 'Nuevo banner'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={busy} onClick={async () => { if (await run(save, 'Banner guardado.')) { onSaved(); onClose(); } }}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Título" className="sm:col-span-2"><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
        <Field label="Descripción" className="sm:col-span-2"><Textarea rows={2} value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
        <div className="sm:col-span-2">
          <ImageField label="Imagen (horizontal)" value={f.imageUrl} onChange={(v) => set('imageUrl', v)} folder="banners" />
        </div>
        <Field label="Patrocinador"><Input value={f.sponsorName} onChange={(e) => set('sponsorName', e.target.value)} /></Field>
        <Field label="Enlace al tocar"><Input type="url" value={f.linkUrl} onChange={(e) => set('linkUrl', e.target.value)} placeholder="https://…" /></Field>
        <Field label="Desde" hint="Vacío = ya"><Input type="datetime-local" value={f.startsAt} onChange={(e) => set('startsAt', e.target.value)} /></Field>
        <Field label="Hasta" hint="Vacío = sin fin"><Input type="datetime-local" value={f.endsAt} onChange={(e) => set('endsAt', e.target.value)} /></Field>
        <Field label="Prioridad" hint="Mayor número = sale antes"><Input type="number" value={f.priority} onChange={(e) => set('priority', e.target.value)} /></Field>
        <div className="flex items-end pb-2"><Check label="Encendido" checked={f.isActive} onChange={(v) => set('isActive', v)} /></div>
      </div>
      <p className="mt-3 text-xs text-stone-500">{live ? '✓ Con estas fechas se verá en la app ahora mismo.' : 'Con estas fechas no está al aire ahora.'}</p>
    </Modal>
  );
}

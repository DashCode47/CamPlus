import { useMemo, useState } from 'react';
import { supabase, unwrap, logAction } from '../lib/supabase';
import { PROMOTION_CATEGORIES, formatDate, fromLocalInput, isActiveWindow, toLocalInput } from '../lib/format';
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

type Promotion = {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  startDate: string;
  endDate: string;
  category: string;
  discount: number | null;
  is_active: boolean;
  how_to_use: string | null;
  conditions: string | null;
  establishment_id: string;
};

type Establishment = {
  id: string;
  name: string;
  description: string | null;
  address: string;
  phone: string | null;
  email: string | null;
  imageUrl: string | null;
  website: string | null;
  instagram: string | null;
  tiktok: string | null;
  type: string | null;
  isActive: boolean;
  isFeatured: boolean;
  featuredUntil: string | null;
  sponsorTier: 'BASIC' | 'PREMIUM' | null;
  promotions: Promotion[];
};

type View = 'ALL' | 'FEATURED' | 'INACTIVE';

const isFeaturedNow = (e: Establishment) =>
  e.isFeatured && (!e.featuredUntil || new Date(e.featuredUntil).getTime() > Date.now());

const promoState = (p: Promotion): { label: string; tone: 'green' | 'amber' | 'gray' | 'blue' } => {
  if (!p.is_active) return { label: 'Apagada', tone: 'gray' };
  if (new Date(p.endDate).getTime() <= Date.now()) return { label: 'Vencida', tone: 'amber' };
  if (new Date(p.startDate).getTime() > Date.now()) return { label: 'Programada', tone: 'blue' };
  return { label: 'Vigente', tone: 'green' };
};

export default function Establishments() {
  const list = useLoader(async () =>
    unwrap(
      await supabase.from('establishments').select('*, promotions(*)').order('name', { ascending: true }),
    ) as Establishment[],
  );
  const [view, setView] = useState<View>('ALL');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | 'new' | null>(null);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (list.data ?? []).filter((e) => {
      if (q && !e.name.toLowerCase().includes(q) && !e.type?.toLowerCase().includes(q)) return false;
      if (view === 'FEATURED') return isFeaturedNow(e);
      if (view === 'INACTIVE') return !e.isActive;
      return true;
    });
  }, [list.data, view, search]);

  const open = openId && openId !== 'new' ? list.data?.find((e) => e.id === openId) ?? null : null;

  return (
    <>
      <PageHeader
        title="Negocios"
        subtitle="Lugares, destacados pagados y sus promociones (pestaña Negocios de la app)."
        actions={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Buscar negocio" />
            <Button variant="primary" onClick={() => setOpenId('new')}>+ Nuevo negocio</Button>
          </>
        }
      />
      <div className="mb-4">
        <Tabs
          value={view}
          onChange={setView}
          options={[
            { value: 'ALL', label: 'Todos', count: list.data?.length ?? null },
            { value: 'FEATURED', label: 'Destacados', count: list.data ? list.data.filter(isFeaturedNow).length : null },
            { value: 'INACTIVE', label: 'Inactivos', count: list.data ? list.data.filter((e) => !e.isActive).length : null },
          ]}
        />
      </div>
      <Card>
        {list.error ? (
          <div className="p-4"><ErrorBox error={list.error} onRetry={list.reload} /></div>
        ) : !list.data ? (
          <div className="px-4"><Spinner /></div>
        ) : rows.length === 0 ? (
          <Empty>No hay negocios aquí.</Empty>
        ) : (
          <Table head={['Negocio', 'Tipo', 'Promociones', 'Destacado', 'Estado']}>
            {rows.map((e) => {
              const promos = e.promotions ?? [];
              const live = promos.filter((p) => promoState(p).label === 'Vigente').length;
              const stale = promos.filter((p) => promoState(p).label === 'Vencida').length;
              return (
                <tr key={e.id} className="cursor-pointer hover:bg-stone-50" onClick={() => setOpenId(e.id)}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Thumb src={e.imageUrl} />
                      <div>
                        <div className="font-medium">{e.name}</div>
                        <div className="text-xs text-stone-500">{e.address}</div>
                      </div>
                    </div>
                  </Td>
                  <Td className="text-stone-600">{e.type || '—'}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {live > 0 && <Badge tone="green">{live} vigente{live > 1 ? 's' : ''}</Badge>}
                      {stale > 0 && <Badge tone="amber">{stale} vencida{stale > 1 ? 's' : ''} encendida{stale > 1 ? 's' : ''}</Badge>}
                      {promos.length === 0 && <span className="text-stone-400">—</span>}
                    </div>
                  </Td>
                  <Td>
                    {isFeaturedNow(e) ? (
                      <div>
                        <Badge tone="gold">{e.sponsorTier === 'PREMIUM' ? 'Premium' : 'Destacado'}</Badge>
                        <div className="mt-1 text-xs text-stone-500">
                          {e.featuredUntil ? `hasta ${formatDate(e.featuredUntil, false)}` : 'sin vencimiento'}
                        </div>
                      </div>
                    ) : e.isFeatured ? (
                      <Badge tone="amber">Venció {formatDate(e.featuredUntil, false)}</Badge>
                    ) : (
                      <span className="text-stone-400">—</span>
                    )}
                  </Td>
                  <Td>{e.isActive ? <Badge tone="green">Activo</Badge> : <Badge>Inactivo</Badge>}</Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
      {openId && (
        <EstablishmentDialog
          key={openId}
          establishment={open}
          onClose={() => setOpenId(null)}
          onChanged={list.reload}
          onCreated={(id) => {
            list.reload();
            setOpenId(id);
          }}
        />
      )}
    </>
  );
}

function EstablishmentDialog({
  establishment,
  onClose,
  onChanged,
  onCreated,
}: {
  establishment: Establishment | null;
  onClose: () => void;
  onChanged: () => void;
  onCreated: (id: string) => void;
}) {
  const [tab, setTab] = useState<'DATA' | 'PROMOS'>('DATA');
  const isNew = !establishment;
  return (
    <Modal open wide title={isNew ? 'Nuevo negocio' : establishment.name} onClose={onClose}>
      {!isNew && (
        <div className="mb-4">
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { value: 'DATA', label: 'Datos y destacado' },
              { value: 'PROMOS', label: 'Promociones', count: establishment.promotions?.length ?? 0 },
            ]}
          />
        </div>
      )}
      {tab === 'DATA' ? (
        <EstablishmentForm establishment={establishment} onSaved={onChanged} onCreated={onCreated} onDeleted={() => { onChanged(); onClose(); }} />
      ) : (
        <Promotions establishment={establishment!} onChanged={onChanged} />
      )}
    </Modal>
  );
}

function EstablishmentForm({
  establishment: e,
  onSaved,
  onCreated,
  onDeleted,
}: {
  establishment: Establishment | null;
  onSaved: () => void;
  onCreated: (id: string) => void;
  onDeleted: () => void;
}) {
  const [f, setF] = useState({
    name: e?.name ?? '',
    type: e?.type ?? '',
    description: e?.description ?? '',
    address: e?.address ?? '',
    phone: e?.phone ?? '',
    email: e?.email ?? '',
    website: e?.website ?? '',
    instagram: e?.instagram ?? '',
    tiktok: e?.tiktok ?? '',
    imageUrl: e?.imageUrl ?? '',
    isActive: e?.isActive ?? true,
    isFeatured: e?.isFeatured ?? false,
    featuredUntil: e?.featuredUntil ? e.featuredUntil.slice(0, 10) : '',
    sponsorTier: e?.sponsorTier ?? '',
  });
  const set = (k: keyof typeof f, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  const { run, busy } = useAction();
  const confirm = useConfirm();

  const save = async () => {
    if (!f.name.trim() || !f.address.trim()) throw new Error('Completa el nombre y la dirección.');
    const payload = {
      name: f.name.trim(),
      type: f.type.trim() || null,
      description: f.description.trim() || null,
      address: f.address.trim(),
      phone: f.phone.trim() || null,
      email: f.email.trim() || null,
      website: f.website.trim() || null,
      instagram: f.instagram.trim() || null,
      tiktok: f.tiktok.trim() || null,
      imageUrl: f.imageUrl.trim() || null,
      isActive: f.isActive,
      isFeatured: f.isFeatured,
      featuredUntil: f.isFeatured && f.featuredUntil ? new Date(`${f.featuredUntil}T23:59:59`).toISOString() : null,
      sponsorTier: f.isFeatured && f.sponsorTier ? f.sponsorTier : null,
    };
    if (e) {
      unwrap(await supabase.from('establishments').update(payload).eq('id', e.id));
      await logAction('EDIT', 'ESTABLISHMENT', e.id, {
        name: payload.name,
        featured: payload.isFeatured,
        until: payload.featuredUntil,
        tier: payload.sponsorTier,
      });
      onSaved();
    } else {
      const row = unwrap(await supabase.from('establishments').insert(payload).select('id').single()) as { id: string };
      await logAction('CREATE', 'ESTABLISHMENT', row.id, { name: payload.name });
      onCreated(row.id);
    }
  };

  const remove = async () => {
    if (!e) return;
    const ok = await confirm({
      title: `Borrar ${e.name}`,
      body: 'Se borran también sus promociones. Si solo deja de pagar, mejor márcalo como inactivo.',
      confirmText: 'Borrar',
      danger: true,
    });
    if (!ok) return;
    if (
      await run(async () => {
        unwrap(await supabase.from('establishments').delete().eq('id', e.id));
        await logAction('DELETE', 'ESTABLISHMENT', e.id, { name: e.name });
      }, 'Negocio borrado.')
    )
      onDeleted();
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre"><Input value={f.name} onChange={(ev) => set('name', ev.target.value)} /></Field>
        <Field label="Tipo" hint="Ej.: Restaurante, Tecnología, Estética"><Input value={f.type} onChange={(ev) => set('type', ev.target.value)} /></Field>
        <Field label="Descripción" className="sm:col-span-2"><Textarea rows={3} value={f.description} onChange={(ev) => set('description', ev.target.value)} /></Field>
        <Field label="Dirección" className="sm:col-span-2"><Input value={f.address} onChange={(ev) => set('address', ev.target.value)} /></Field>
        <Field label="Teléfono / WhatsApp"><Input value={f.phone} onChange={(ev) => set('phone', ev.target.value)} /></Field>
        <Field label="Correo"><Input type="email" value={f.email} onChange={(ev) => set('email', ev.target.value)} /></Field>
        <Field label="Sitio web"><Input value={f.website} onChange={(ev) => set('website', ev.target.value)} /></Field>
        <Field label="Instagram"><Input value={f.instagram} onChange={(ev) => set('instagram', ev.target.value)} /></Field>
        <Field label="TikTok"><Input value={f.tiktok} onChange={(ev) => set('tiktok', ev.target.value)} /></Field>
        <div className="sm:col-span-2">
          <ImageField label="Imagen" value={f.imageUrl} onChange={(v) => set('imageUrl', v)} folder="establishments" />
        </div>
      </div>

      <div className="rounded-lg border border-yellow-200 bg-yellow-50/50 p-4">
        <Check
          label="Destacado (pagado)"
          hint="Insignia, borde dorado y aparece primero."
          checked={f.isFeatured}
          onChange={(v) => set('isFeatured', v)}
        />
        {f.isFeatured && (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label="Destacado hasta" hint="Vacío = sin vencimiento.">
              <Input type="date" value={f.featuredUntil} onChange={(ev) => set('featuredUntil', ev.target.value)} />
            </Field>
            <Field label="Plan">
              <Select value={f.sponsorTier} onChange={(ev) => set('sponsorTier', ev.target.value)}>
                <option value="">Sin plan</option>
                <option value="BASIC">Básico</option>
                <option value="PREMIUM">Premium</option>
              </Select>
            </Field>
          </div>
        )}
      </div>

      <Check label="Activo" hint="Si se apaga, no aparece en la app." checked={f.isActive} onChange={(v) => set('isActive', v)} />

      <div className="flex justify-between border-t border-stone-200 pt-4">
        {e ? <Button variant="ghost" className="text-red-600" onClick={remove}>Borrar negocio</Button> : <span />}
        <Button variant="primary" disabled={busy} onClick={() => run(save, e ? 'Cambios guardados.' : 'Negocio creado. Ahora agrega sus promociones.')}>
          Guardar
        </Button>
      </div>
    </div>
  );
}

function Promotions({ establishment, onChanged }: { establishment: Establishment; onChanged: () => void }) {
  const [editing, setEditing] = useState<Partial<Promotion> | null>(null);
  const { run } = useAction();
  const confirm = useConfirm();
  const promos = [...(establishment.promotions ?? [])].sort((a, b) => b.endDate.localeCompare(a.endDate));

  const toggle = async (p: Promotion) => {
    if (
      await run(async () => {
        unwrap(await supabase.from('promotions').update({ is_active: !p.is_active }).eq('id', p.id));
        await logAction(p.is_active ? 'DISABLE' : 'ENABLE', 'PROMOTION', p.id, { title: p.title });
      }, p.is_active ? 'Promoción apagada.' : 'Promoción encendida.')
    )
      onChanged();
  };

  const remove = async (p: Promotion) => {
    if (!(await confirm({ title: 'Borrar promoción', body: p.title, confirmText: 'Borrar', danger: true }))) return;
    if (
      await run(async () => {
        unwrap(await supabase.from('promotions').delete().eq('id', p.id));
        await logAction('DELETE', 'PROMOTION', p.id, { title: p.title });
      }, 'Promoción borrada.')
    )
      onChanged();
  };

  if (editing) {
    return (
      <PromotionForm
        initial={editing}
        establishmentId={establishment.id}
        onCancel={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          onChanged();
        }}
      />
    );
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Button size="sm" variant="primary" onClick={() => setEditing({ category: 'FOOD', is_active: true, discount: 0 })}>
          + Nueva promoción
        </Button>
      </div>
      {promos.length === 0 ? (
        <Empty>Sin promociones. Sin una promoción vigente el negocio no sale en la vista Beneficios.</Empty>
      ) : (
        <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200">
          {promos.map((p) => {
            const st = promoState(p);
            return (
              <li key={p.id} className="flex items-center gap-3 px-3 py-3">
                <Thumb src={p.imageUrl} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{p.title}</span>
                    <Badge tone={st.tone}>{st.label}</Badge>
                    {!!p.discount && <Badge>-{p.discount}%</Badge>}
                  </div>
                  <div className="text-xs text-stone-500">
                    {formatDate(p.startDate, false)} → {formatDate(p.endDate, false)} · {PROMOTION_CATEGORIES[p.category] ?? p.category}
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => toggle(p)}>{p.is_active ? 'Apagar' : 'Encender'}</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing(p)}>Editar</Button>
                <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(p)}>Borrar</Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function PromotionForm({
  initial,
  establishmentId,
  onCancel,
  onSaved,
}: {
  initial: Partial<Promotion>;
  establishmentId: string;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const now = new Date();
  const inMonth = new Date(now.getTime() + 30 * 86400000);
  const [f, setF] = useState({
    title: initial.title ?? '',
    description: initial.description ?? '',
    category: initial.category ?? 'FOOD',
    discount: String(initial.discount ?? 0),
    startDate: toLocalInput(initial.startDate ?? now.toISOString()),
    endDate: toLocalInput(initial.endDate ?? inMonth.toISOString()),
    imageUrl: initial.imageUrl ?? '',
    is_active: initial.is_active ?? true,
    how_to_use: initial.how_to_use ?? '',
    conditions: initial.conditions ?? '',
  });
  const set = (k: keyof typeof f, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  const { run, busy } = useAction();

  const save = async () => {
    const payload = {
      title: f.title.trim(),
      description: f.description.trim(),
      category: f.category,
      discount: Number(f.discount) || 0,
      startDate: fromLocalInput(f.startDate),
      endDate: fromLocalInput(f.endDate),
      imageUrl: f.imageUrl.trim() || null,
      is_active: f.is_active,
      how_to_use: f.how_to_use.trim() || null,
      conditions: f.conditions.trim() || null,
      establishment_id: establishmentId,
    };
    if (!payload.title || !payload.description || !payload.startDate || !payload.endDate) {
      throw new Error('Completa título, descripción y fechas.');
    }
    if (payload.endDate <= payload.startDate) throw new Error('La fecha de fin debe ser posterior al inicio.');
    if (initial.id) {
      unwrap(await supabase.from('promotions').update(payload).eq('id', initial.id));
      await logAction('EDIT', 'PROMOTION', initial.id, { title: payload.title });
    } else {
      const row = unwrap(await supabase.from('promotions').insert(payload).select('id').single()) as { id: string };
      await logAction('CREATE', 'PROMOTION', row.id, { title: payload.title });
    }
  };

  const live = f.is_active && isActiveWindow(fromLocalInput(f.startDate), fromLocalInput(f.endDate));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Título" className="sm:col-span-2"><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
        <Field label="Descripción" className="sm:col-span-2"><Textarea rows={3} value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
        <Field label="Cómo usarla" hint="Qué hace el estudiante en el local" className="sm:col-span-2"><Textarea rows={2} value={f.how_to_use} onChange={(e) => set('how_to_use', e.target.value)} /></Field>
        <Field label="Condiciones" hint="Días, productos o límites" className="sm:col-span-2"><Textarea rows={2} value={f.conditions} onChange={(e) => set('conditions', e.target.value)} /></Field>
        <Field label="Categoría">
          <Select value={f.category} onChange={(e) => set('category', e.target.value)}>
            {Object.entries(PROMOTION_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <Field label="Descuento (%)" hint="0 si no aplica">
          <Input type="number" min="0" max="100" value={f.discount} onChange={(e) => set('discount', e.target.value)} />
        </Field>
        <Field label="Desde"><Input type="datetime-local" value={f.startDate} onChange={(e) => set('startDate', e.target.value)} /></Field>
        <Field label="Hasta"><Input type="datetime-local" value={f.endDate} onChange={(e) => set('endDate', e.target.value)} /></Field>
        <div className="sm:col-span-2">
          <ImageField label="Imagen" value={f.imageUrl} onChange={(v) => set('imageUrl', v)} folder="promotions" />
        </div>
      </div>
      <Check label="Encendida" checked={f.is_active} onChange={(v) => set('is_active', v)} />
      <p className="text-xs text-stone-500">
        {live ? '✓ Con estas fechas se verá en la app ahora mismo.' : 'Con estas fechas no se verá en la app todavía (o ya venció).'}
      </p>
      <div className="flex justify-end gap-2 border-t border-stone-200 pt-4">
        <Button onClick={onCancel}>Volver</Button>
        <Button
          variant="primary"
          disabled={busy}
          onClick={async () => {
            if (await run(save, 'Promoción guardada.')) onSaved();
          }}
        >
          Guardar promoción
        </Button>
      </div>
    </div>
  );
}

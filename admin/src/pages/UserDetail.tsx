import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase, unwrap, logAction } from '../lib/supabase';
import { getUser, displayName, setRole, unbanUser } from '../lib/users';
import { formatDate, timeAgo, money, PLAN_CATEGORIES } from '../lib/format';
import BanDialog from '../components/BanDialog';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Check,
  Empty,
  ErrorBox,
  Field,
  Input,
  PageHeader,
  Spinner,
  useAction,
  useConfirm,
  useLoader,
} from '../components/ui';

type Content = {
  events: { id: string; nombre: string; fecha_inicio: string; is_acepted: boolean | null }[];
  products: { id: string; title: string; price: number | null; isActive: boolean; created_at: string }[];
  plans: { id: string; title: string; category: string; date: string; status: string }[];
  trips: { id: string; origin: string; destination: string; departure_time: string; status: string }[];
};

async function loadContent(id: string): Promise<Content> {
  const [events, products, plans, trips] = await Promise.all([
    supabase.from('events').select('id, nombre, fecha_inicio, is_acepted').eq('creado_por', id).order('fecha_inicio', { ascending: false }).limit(20),
    supabase.from('products').select('id, title, price, isActive, created_at').eq('authorId', id).order('created_at', { ascending: false }).limit(20),
    supabase.from('plans').select('id, title, category, date, status').eq('creator_id', id).order('date', { ascending: false }).limit(20),
    supabase.from('trips').select('id, origin, destination, departure_time, status').eq('driver_id', id).order('departure_time', { ascending: false }).limit(20),
  ]);
  return {
    events: unwrap(events) ?? [],
    products: unwrap(products) ?? [],
    plans: unwrap(plans) ?? [],
    trips: unwrap(trips) ?? [],
  };
}

export default function UserDetail() {
  const { id = '' } = useParams();
  const user = useLoader(() => getUser(id), [id]);
  const content = useLoader(() => loadContent(id), [id]);
  const [banOpen, setBanOpen] = useState(false);
  const confirm = useConfirm();
  const { run, busy } = useAction();

  if (user.loading && !user.data) return <Spinner />;
  if (user.error) return <ErrorBox error={user.error} onRetry={user.reload} />;
  const u = user.data;
  if (!u) return <Empty>Este usuario no existe.</Empty>;

  const toggleRole = async (role: 'ADMIN' | 'MODERATOR', enabled: boolean) => {
    const name = role === 'ADMIN' ? 'admin' : 'moderador';
    const ok = await confirm({
      title: enabled ? `Hacer ${name}` : `Quitar rol de ${name}`,
      body:
        role === 'ADMIN' && enabled
          ? 'Podrá entrar a este panel y cambiar todo: usuarios, contenido y negocios.'
          : role === 'MODERATOR' && enabled
            ? 'Podrá revisar confesiones reportadas desde la app y desde este panel.'
            : undefined,
    });
    if (!ok) return;
    if (await run(() => setRole(u.id, role, enabled), 'Rol actualizado.')) user.reload();
  };

  const unban = async () => {
    if (!(await confirm({ title: `Desbloquear a ${displayName(u)}`, body: 'Podrá volver a entrar y publicar.' }))) return;
    if (await run(() => unbanUser(u.id), 'Usuario desbloqueado.')) user.reload();
  };

  const hideAll = async () => {
    const ok = await confirm({
      title: 'Ocultar su contenido',
      body: 'Se quitan de la venta sus productos y se cancelan sus planes próximos. Sus eventos no se tocan: revísalos abajo.',
      confirmText: 'Ocultar',
      danger: true,
    });
    if (!ok) return;
    const done = await run(async () => {
      unwrap(await supabase.from('products').update({ isActive: false }).eq('authorId', u.id).eq('isActive', true));
      unwrap(
        await supabase
          .from('plans')
          .update({ status: 'CANCELLED' })
          .eq('creator_id', u.id)
          .eq('status', 'ACTIVE')
          .gte('date', new Date().toISOString().slice(0, 10)),
      );
      await logAction('HIDE_ALL_CONTENT', 'USER', u.id);
    }, 'Contenido ocultado.');
    if (done) content.reload();
  };

  return (
    <>
      <Link to="/usuarios" className="mb-3 inline-block text-sm text-stone-500 hover:text-stone-800">
        ← Usuarios
      </Link>
      <PageHeader
        title={displayName(u)}
        subtitle={u.email}
        actions={
          u.is_banned ? (
            <Button onClick={unban} disabled={busy}>Desbloquear</Button>
          ) : (
            !u.is_admin && (
              <Button variant="danger" onClick={() => setBanOpen(true)}>
                Bloquear
              </Button>
            )
          )
        }
      />

      {u.is_banned && (
        <Card className="mb-4 border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <b>Bloqueado</b> desde {formatDate(u.banned_at)}{' '}
          {u.banned_until ? `hasta ${formatDate(u.banned_until)}` : '(indefinido)'}. Motivo: {u.ban_reason}
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-3">
            <Avatar src={u.avatar_url} name={displayName(u)} />
            <div className="flex flex-wrap gap-1">
              {u.is_admin && <Badge tone="green">Admin</Badge>}
              {u.is_moderator && <Badge tone="blue">Moderador</Badge>}
              {u.is_premium && <Badge tone="gold">Premium</Badge>}
            </div>
          </div>
          <dl className="space-y-2 text-sm">
            <Info label="Carrera" value={u.career || '—'} />
            <Info label="Registro" value={formatDate(u.created_at)} />
            <Info label="Última vez" value={timeAgo(u.last_sign_in_at)} />
            <Info label="ID" value={<code className="text-xs">{u.id}</code>} />
          </dl>

          <div className="mt-5 space-y-3 border-t border-stone-200 pt-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-stone-400">Roles</div>
            <Check
              label="Administrador"
              hint="Acceso completo a este panel."
              checked={u.is_admin}
              onChange={(v) => toggleRole('ADMIN', v)}
            />
            <Check
              label="Moderador de confesiones"
              hint="Revisa reportes en la app y aquí."
              checked={u.is_moderator}
              onChange={(v) => toggleRole('MODERATOR', v)}
            />
          </div>

          <PremiumBox
            key={`${u.is_premium}-${u.premium_until}`}
            userId={u.id}
            isPremium={u.is_premium}
            until={u.premium_until}
            onDone={user.reload}
          />
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex justify-end">
            <Button size="sm" variant="ghost" className="text-red-600" onClick={hideAll}>
              Ocultar todo su contenido
            </Button>
          </div>
          {content.error ? (
            <ErrorBox error={content.error} onRetry={content.reload} />
          ) : !content.data ? (
            <Spinner />
          ) : (
            <>
              <Section title="Eventos" to="/eventos" count={content.data.events.length}>
                {content.data.events.map((e) => (
                  <Item key={e.id} title={e.nombre} meta={formatDate(e.fecha_inicio)}>
                    {e.is_acepted ? <Badge tone="green">Aprobado</Badge> : <Badge tone="amber">En revisión</Badge>}
                  </Item>
                ))}
              </Section>
              <Section title="Marketplace" to="/marketplace" count={content.data.products.length}>
                {content.data.products.map((p) => (
                  <Item key={p.id} title={p.title} meta={`${money(p.price)} · ${formatDate(p.created_at, false)}`}>
                    {p.isActive ? <Badge tone="green">En venta</Badge> : <Badge>Retirado</Badge>}
                  </Item>
                ))}
              </Section>
              <Section title="Planes creados" to="/planes" count={content.data.plans.length}>
                {content.data.plans.map((p) => (
                  <Item key={p.id} title={p.title} meta={`${PLAN_CATEGORIES[p.category] ?? p.category} · ${formatDate(p.date, false)}`}>
                    <Badge tone={p.status === 'ACTIVE' ? 'green' : 'gray'}>{p.status === 'ACTIVE' ? 'Activo' : p.status === 'CANCELLED' ? 'Cancelado' : 'Terminado'}</Badge>
                  </Item>
                ))}
              </Section>
              <Section title="Viajes como conductor" count={content.data.trips.length}>
                {content.data.trips.map((t) => (
                  <Item key={t.id} title={`${t.origin} → ${t.destination}`} meta={formatDate(t.departure_time)}>
                    <Badge>{t.status}</Badge>
                  </Item>
                ))}
              </Section>
            </>
          )}
          <p className="text-xs text-stone-500">
            Las confesiones son anónimas: ni el panel ni los moderadores pueden ver quién las escribió.
          </p>
        </div>
      </div>

      <BanDialog user={banOpen ? u : null} onClose={() => setBanOpen(false)} onDone={user.reload} />
    </>
  );
}

function PremiumBox({
  userId,
  isPremium,
  until,
  onDone,
}: {
  userId: string;
  isPremium: boolean;
  until: string | null;
  onDone: () => void;
}) {
  const [on, setOn] = useState(isPremium);
  const [date, setDate] = useState(until ? until.slice(0, 10) : '');
  const { run, busy } = useAction();
  const dirty = on !== isPremium || date !== (until ? until.slice(0, 10) : '');

  const save = async () => {
    const ok = await run(async () => {
      unwrap(
        await supabase
          .from('profiles')
          .update({ is_premium: on, premium_until: on && date ? new Date(`${date}T23:59:59`).toISOString() : null })
          .eq('id', userId),
      );
      await logAction(on ? 'GRANT_PREMIUM' : 'REVOKE_PREMIUM', 'USER', userId, { until: date || null });
    }, 'Premium actualizado.');
    if (ok) onDone();
  };

  return (
    <div className="mt-5 space-y-3 border-t border-stone-200 pt-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-stone-400">Premium (fase 3)</div>
      <Check label="Premium" checked={on} onChange={setOn} />
      {on && (
        <Field label="Vence" hint="Vacío = sin vencimiento.">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      )}
      {dirty && (
        <Button size="sm" variant="primary" disabled={busy} onClick={save}>
          Guardar
        </Button>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-stone-500">{label}</dt>
      <dd className="text-right text-stone-900">{value}</dd>
    </div>
  );
}

function Section({
  title,
  count,
  to,
  children,
}: {
  title: string;
  count: number;
  to?: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
        <h3 className="text-sm font-semibold">
          {title} <span className="font-normal text-stone-400">{count}</span>
        </h3>
        {to && (
          <Link to={to} className="text-xs text-brand-700 hover:underline">
            Ir a {title.toLowerCase()} →
          </Link>
        )}
      </div>
      {count === 0 ? <div className="px-4 py-4 text-sm text-stone-400">Nada todavía.</div> : <ul className="divide-y divide-stone-100">{children}</ul>}
    </Card>
  );
}

function Item({ title, meta, children }: { title: string; meta: string; children?: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-2.5">
      <div className="min-w-0">
        <div className="truncate text-sm font-medium">{title}</div>
        <div className="text-xs text-stone-500">{meta}</div>
      </div>
      {children}
    </li>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, unwrap } from '../lib/supabase';
import { Card, ErrorBox, PageHeader, Spinner, Stat, useLoader } from '../components/ui';

type Stats = {
  users_total: number;
  users_new_7d: number;
  users_active_7d: number;
  users_banned: number;
  events_pending: number;
  events_upcoming: number;
  confessions_pending: number;
  confessions_7d: number;
  establishments_active: number;
  establishments_featured: number;
  promotions_active: number;
  promotions_expired_on: number;
  banners_active: number;
  jobs_active: number;
  products_active: number;
  plans_upcoming: number;
  engagement_30d: { impressions: number; clicks: number; contacts: number };
};

type DayRow = { day: string; signups: number };

const n = (v: number | undefined) => (v ?? 0).toLocaleString('es-EC');

export default function Dashboard() {
  const navigate = useNavigate();
  const stats = useLoader(async () => unwrap(await supabase.rpc('admin_dashboard_stats')) as Stats);
  const days = useLoader(
    async () => unwrap(await supabase.rpc('admin_signups_by_day', { p_days: 30 })) as DayRow[],
  );

  if (stats.loading && !stats.data) return <Spinner />;
  if (stats.error) return <ErrorBox error={stats.error} onRetry={stats.reload} />;
  const s = stats.data!;

  const todo = [
    s.events_pending > 0 && {
      text: `${s.events_pending} ${s.events_pending === 1 ? 'evento espera' : 'eventos esperan'} aprobación`,
      to: '/eventos',
    },
    s.confessions_pending > 0 && {
      text: `${s.confessions_pending} ${s.confessions_pending === 1 ? 'confesión reportada' : 'confesiones reportadas'} sin revisar`,
      to: '/confesiones',
    },
    s.promotions_expired_on > 0 && {
      text: `${s.promotions_expired_on} ${s.promotions_expired_on === 1 ? 'promoción vencida sigue' : 'promociones vencidas siguen'} activa${s.promotions_expired_on === 1 ? '' : 's'}`,
      to: '/negocios',
    },
  ].filter(Boolean) as { text: string; to: string }[];

  return (
    <>
      <PageHeader title="Inicio" subtitle="Lo que pasa hoy en CamPlus." />

      {todo.length > 0 && (
        <Card className="mb-6 border-amber-300 bg-amber-50 p-4">
          <div className="mb-2 text-sm font-semibold text-amber-900">Por revisar</div>
          <ul className="space-y-1">
            {todo.map((t) => (
              <li key={t.to}>
                <button onClick={() => navigate(t.to)} className="text-sm text-amber-900 underline-offset-2 hover:underline">
                  → {t.text}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <h2 className="mb-3 text-sm font-semibold text-stone-500">Comunidad</h2>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Usuarios" value={n(s.users_total)} hint={`+${n(s.users_new_7d)} en 7 días`} onClick={() => navigate('/usuarios')} />
        <Stat label="Entraron en 7 días" value={n(s.users_active_7d)} hint={pct(s.users_active_7d, s.users_total) + ' del total'} />
        <Stat label="Confesiones (7 días)" value={n(s.confessions_7d)} />
        <Stat
          label="Bloqueados"
          value={n(s.users_banned)}
          onClick={() => navigate('/usuarios?filtro=BANNED')}
        />
      </div>

      <h2 className="mb-3 text-sm font-semibold text-stone-500">Contenido</h2>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          label="Eventos por aprobar"
          value={n(s.events_pending)}
          tone={s.events_pending ? 'warn' : 'default'}
          onClick={() => navigate('/eventos')}
        />
        <Stat label="Eventos próximos" value={n(s.events_upcoming)} onClick={() => navigate('/eventos')} />
        <Stat label="Planes próximos" value={n(s.plans_upcoming)} onClick={() => navigate('/planes')} />
        <Stat label="Productos en venta" value={n(s.products_active)} onClick={() => navigate('/marketplace')} />
      </div>

      <h2 className="mb-3 text-sm font-semibold text-stone-500">Ventas</h2>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          label="Negocios destacados"
          value={n(s.establishments_featured)}
          hint={`de ${n(s.establishments_active)} activos`}
          onClick={() => navigate('/negocios')}
        />
        <Stat label="Promociones vigentes" value={n(s.promotions_active)} onClick={() => navigate('/negocios')} />
        <Stat label="Banners al aire" value={n(s.banners_active)} onClick={() => navigate('/banners')} />
        <Stat label="Empleos activos" value={n(s.jobs_active)} onClick={() => navigate('/empleos')} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold">Nuevos usuarios por día</h2>
            <span className="text-xs text-stone-500">Últimos 30 días</span>
          </div>
          {days.error ? (
            <ErrorBox error={days.error} />
          ) : days.data ? (
            <SignupsChart rows={days.data} />
          ) : (
            <Spinner />
          )}
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold">Anuncios (30 días)</h2>
          <dl className="space-y-3">
            <Row label="Impresiones" value={n(s.engagement_30d?.impressions)} />
            <Row label="Clics" value={n(s.engagement_30d?.clicks)} />
            <Row label="Contactos" value={n(s.engagement_30d?.contacts)} />
            <Row
              label="CTR"
              value={pct(s.engagement_30d?.clicks ?? 0, s.engagement_30d?.impressions ?? 0)}
            />
          </dl>
          <button onClick={() => navigate('/metricas')} className="mt-4 text-sm font-medium text-brand-700 hover:underline">
            Ver por anuncio →
          </button>
        </Card>
      </div>
    </>
  );
}

function pct(a: number, b: number) {
  if (!b) return '—';
  return `${Math.round((100 * a) / b)} %`;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-sm text-stone-600">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** Single-series bar chart: one bar per day, hover shows the exact value. */
function SignupsChart({ rows }: { rows: DayRow[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...rows.map((r) => Number(r.signups)));
  const total = rows.reduce((a, r) => a + Number(r.signups), 0);
  const label = (d: string) =>
    new Date(`${d}T12:00:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });
  const active = hover != null ? rows[hover] : null;

  return (
    <div>
      <div className="mb-2 h-5 text-sm text-stone-600">
        {active ? (
          <>
            <b className="tabular-nums text-stone-900">{active.signups}</b> el {label(active.day)}
          </>
        ) : (
          <>
            <b className="tabular-nums text-stone-900">{total}</b> en total
          </>
        )}
      </div>
      <div className="relative flex h-40 items-end gap-[2px] border-b border-stone-200" onMouseLeave={() => setHover(null)}>
        <span className="absolute -top-1 right-0 text-[10px] tabular-nums text-stone-400">{max}</span>
        {rows.map((r, i) => {
          const h = (Number(r.signups) / max) * 100;
          return (
            <div
              key={r.day}
              className="flex h-full flex-1 cursor-default items-end"
              onMouseEnter={() => setHover(i)}
              aria-hidden
            >
              <div
                className={`w-full rounded-t-[4px] ${hover === i ? 'bg-brand-700' : 'bg-brand-600'}`}
                style={{ height: Number(r.signups) ? `max(${h}%, 2px)` : 0 }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-stone-400">
        <span>{rows[0] && label(rows[0].day)}</span>
        <span>{rows.at(-1) && label(rows.at(-1)!.day)}</span>
      </div>
      <table className="sr-only">
        <caption>Nuevos usuarios por día</caption>
        <tbody>
          {rows.map((r) => (
            <tr key={r.day}>
              <th>{r.day}</th>
              <td>{r.signups}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

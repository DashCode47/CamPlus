import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase, unwrap } from '../lib/supabase';
import { REPORT_REASONS, formatDate, timeAgo } from '../lib/format';
import { Badge, Button, Card, Empty, ErrorBox, PageHeader, Spinner, Tabs, useAction, useLoader } from '../components/ui';

type Target = 'PRODUCT' | 'EVENT' | 'PLAN' | 'TRIP';

type Report = {
  target_type: Target;
  target_id: string;
  target_title: string;
  owner_id: string | null;
  owner_name: string | null;
  report_count: number;
  reasons: Record<string, number>;
  last_reported_at: string;
  resolution: 'KEEP' | 'REMOVE' | null;
  resolved_at: string | null;
};

const TARGETS: Record<Target, { label: string; page?: string }> = {
  PRODUCT: { label: 'Producto', page: '/marketplace' },
  EVENT: { label: 'Evento', page: '/eventos' },
  PLAN: { label: 'Plan', page: '/planes' },
  TRIP: { label: 'Viaje' },
};

export default function Reports() {
  const [status, setStatus] = useState<'PENDING' | 'REVIEWED'>('PENDING');
  const queue = useLoader(
    async () => unwrap(await supabase.rpc('admin_get_reports', { p_status: status })) as Report[],
    [status],
  );
  const { run, busy } = useAction();

  // The database hides the content and records the action in the same step.
  const resolve = async (r: Report, action: 'KEEP' | 'REMOVE') => {
    const ok = await run(
      async () => {
        unwrap(await supabase.rpc('admin_resolve_report', { p_type: r.target_type, p_id: r.target_id, p_action: action }));
      },
      action === 'KEEP' ? 'Reporte descartado.' : 'Publicación oculta.',
    );
    if (ok) queue.reload();
  };

  return (
    <>
      <PageHeader
        title="Reportes"
        subtitle="Productos, eventos, planes y viajes reportados. Ocultar no borra nada. Las confesiones se revisan aparte."
      />
      <div className="mb-4">
        <Tabs
          value={status}
          onChange={setStatus}
          options={[
            { value: 'PENDING', label: 'Por revisar', count: status === 'PENDING' ? queue.data?.length ?? null : null },
            { value: 'REVIEWED', label: 'Historial' },
          ]}
        />
      </div>
      {queue.error ? (
        <ErrorBox error={queue.error} onRetry={queue.reload} />
      ) : !queue.data ? (
        <Spinner />
      ) : queue.data.length === 0 ? (
        <Card><Empty>{status === 'PENDING' ? 'No hay reportes pendientes. 🎉' : 'Todavía no hay revisiones.'}</Empty></Card>
      ) : (
        <div className="space-y-3">
          {queue.data.map((r) => (
            <Card key={`${r.target_type}-${r.target_id}-${r.resolution}`} className="p-4">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <Badge>{TARGETS[r.target_type].label}</Badge>
                {r.resolution === 'KEEP' && <Badge tone="green">Descartado</Badge>}
                {r.resolution === 'REMOVE' && <Badge tone="red">Oculto</Badge>}
                <Badge tone="amber">{r.report_count} reporte{r.report_count === 1 ? '' : 's'}</Badge>
                {Object.entries(r.reasons ?? {}).map(([reason, n]) => (
                  <Badge key={reason}>{REPORT_REASONS[reason] ?? reason} ×{n}</Badge>
                ))}
              </div>
              <p className="text-[15px] font-medium text-stone-900">{r.target_title}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-stone-500">
                  {r.owner_id ? (
                    <Link className="underline" to={`/usuarios/${r.owner_id}`}>{r.owner_name || 'Sin nombre'}</Link>
                  ) : (
                    'Cuenta eliminada'
                  )}
                  {TARGETS[r.target_type].page && (
                    <> · <Link className="underline" to={TARGETS[r.target_type].page!}>Ver la sección</Link></>
                  )}
                  {` · último reporte ${timeAgo(r.last_reported_at)}`}
                  {r.resolved_at && ` · revisado ${formatDate(r.resolved_at)}`}
                </div>
                {status === 'PENDING' && (
                  <div className="flex gap-2">
                    <Button size="sm" disabled={busy} onClick={() => resolve(r, 'KEEP')}>Descartar</Button>
                    <Button size="sm" variant="danger" disabled={busy} onClick={() => resolve(r, 'REMOVE')}>Ocultar</Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

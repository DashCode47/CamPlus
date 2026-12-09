import { useState } from 'react';
import { supabase, unwrap, logAction } from '../lib/supabase';
import { REPORT_REASONS, formatDate, timeAgo } from '../lib/format';
import { Badge, Button, Card, Empty, ErrorBox, PageHeader, Spinner, Tabs, useAction, useLoader } from '../components/ui';

type QueueItem = {
  id: string;
  content: string;
  like_count: number;
  report_count: number;
  hidden: boolean;
  review_action: 'KEEP' | 'REMOVE' | null;
  reviewed_at: string | null;
  created_at: string;
  last_reported_at: string | null;
  reasons: Record<string, number>;
};

export default function Confessions() {
  const [status, setStatus] = useState<'PENDING' | 'REVIEWED'>('PENDING');
  const queue = useLoader(
    async () => unwrap(await supabase.rpc('get_moderation_queue', { p_status: status })) as QueueItem[],
    [status],
  );
  const { run, busy } = useAction();

  const moderate = async (c: QueueItem, action: 'KEEP' | 'REMOVE') => {
    const ok = await run(async () => {
      unwrap(await supabase.rpc('moderate_confession', { p_id: c.id, p_action: action }));
      await logAction(action === 'KEEP' ? 'KEEP' : 'REMOVE', 'CONFESSION', c.id, { reports: c.report_count });
    }, action === 'KEEP' ? 'Se mantiene publicada.' : 'Confesión eliminada.');
    if (ok) queue.setData((q) => (q ?? []).filter((x) => x.id !== c.id));
  };

  return (
    <>
      <PageHeader
        title="Confesiones"
        subtitle="Reportadas por los estudiantes. Son anónimas: nadie, ni los admins, ve quién las escribió."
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
          {queue.data.map((c) => (
            <Card key={c.id} className="p-4">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                {c.hidden && status === 'PENDING' && <Badge tone="red">Oculta automáticamente</Badge>}
                {c.review_action === 'KEEP' && <Badge tone="green">Mantenida</Badge>}
                {c.review_action === 'REMOVE' && <Badge tone="red">Eliminada</Badge>}
                <Badge tone="amber">{c.report_count} reporte{c.report_count === 1 ? '' : 's'}</Badge>
                {Object.entries(c.reasons ?? {}).map(([r, n]) => (
                  <Badge key={r}>
                    {REPORT_REASONS[r] ?? r} ×{n}
                  </Badge>
                ))}
              </div>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-stone-900">{c.content}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-stone-500">
                  Publicada {formatDate(c.created_at)} · ♥ {c.like_count}
                  {c.last_reported_at && ` · último reporte ${timeAgo(c.last_reported_at)}`}
                  {c.reviewed_at && ` · revisada ${formatDate(c.reviewed_at)}`}
                </div>
                {status === 'PENDING' && (
                  <div className="flex gap-2">
                    <Button size="sm" disabled={busy} onClick={() => moderate(c, 'KEEP')}>Mantener</Button>
                    <Button size="sm" variant="danger" disabled={busy} onClick={() => moderate(c, 'REMOVE')}>Eliminar</Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
          <p className="text-xs text-stone-500">
            Quien acumula 3 confesiones eliminadas en 30 días no puede publicar durante 7 días (lo aplica la base sin revelar quién es).
          </p>
        </div>
      )}
    </>
  );
}

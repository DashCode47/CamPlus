import { useState } from 'react';
import { supabase, unwrap, logAction } from '../lib/supabase';
import { in30Days, jobView, type Job, type JobView } from '../lib/jobs';
import { Button, Card, ErrorBox, PageHeader, SearchInput, Spinner, Tabs, useAction, useConfirm, useLoader } from '../components/ui';
import { JobDetails } from '../components/jobs/JobDetails';
import { JobForm } from '../components/jobs/JobForm';
import { JobList } from '../components/jobs/JobList';
import { JobReview } from '../components/jobs/JobReview';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const NOTHING: Record<JobView, { title: string; body: string }> = {
  REVIEW: { title: 'Nada por aprobar', body: 'Para traer pasantías nuevas, abre actualizar-pasantias.command en tu Mac.' },
  LIVE: { title: 'No hay ofertas publicadas', body: 'Aprueba una de la primera pestaña o crea una nueva.' },
  OFF: { title: 'Nada por aquí', body: 'Aquí quedan las ofertas vencidas y las que apagues.' },
};

export default function Jobs() {
  const jobs = useLoader(async () =>
    unwrap(await supabase.from('job_postings').select('*').order('created_at', { ascending: false })) as Job[],
  );
  const [chosenView, setChosenView] = useState<JobView | null>(null);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** On narrow screens the list and the offer take turns. */
  const [opened, setOpened] = useState(false);
  const [editing, setEditing] = useState<Partial<Job> | null>(null);
  const { run, busy } = useAction();
  const confirm = useConfirm();

  const all = jobs.data ?? [];
  const count = (v: JobView) => (jobs.data ? all.filter((j) => jobView(j) === v).length : null);
  // Starts where there is work to do.
  const view = chosenView ?? (count('REVIEW') ? 'REVIEW' : 'LIVE');
  const term = plain(search.trim());
  const rows = all.filter((j) => jobView(j) === view && (!term || plain(`${j.title} ${j.company} ${j.location ?? ''}`).includes(term)));
  const index = Math.max(0, rows.findIndex((j) => j.id === selectedId));
  const job = rows[index] as Job | undefined;

  const select = (id: string | null) => {
    setSelectedId(id);
    setOpened(!!id);
  };
  const changeView = (v: JobView) => {
    setChosenView(v);
    setSelectedId(null);
    setOpened(false);
  };

  /** Does something that takes the offer out of this tab, and moves on to the next one. */
  const andNext = async (j: Job, action: () => Promise<unknown>, ok: string) => {
    const next = rows[index + 1] ?? rows[index - 1];
    if (!(await run(action, ok))) return;
    // Stay on this tab even when its last offer leaves.
    setChosenView(view);
    await jobs.reload();
    if (j.id === job?.id) {
      setSelectedId(next?.id ?? null);
      if (!next) setOpened(false);
    }
  };

  const patch = (j: Job, p: Partial<Job>, action: string, ok: string) =>
    andNext(j, async () => {
      unwrap(await supabase.from('job_postings').update(p).eq('id', j.id));
      await logAction(action, 'JOB', j.id, { title: p.title ?? j.title, company: p.company ?? j.company });
    }, ok);

  const remove = async (j: Job) => {
    const review = j.needs_review;
    const yes = await confirm({
      title: review ? 'Descartar oferta' : 'Borrar oferta',
      body: `${[j.title, j.company].filter(Boolean).join(', ')}. ${j.source_name ? 'No volverá a traerse.' : 'No se puede deshacer.'}`,
      confirmText: review ? 'Descartar' : 'Borrar',
      danger: true,
    });
    if (!yes) return;
    await andNext(j, async () => {
      unwrap(await supabase.from('job_postings').delete().eq('id', j.id));
      await logAction('DELETE', 'JOB', j.id, { title: j.title });
    }, review ? 'Oferta descartada.' : 'Oferta borrada.');
  };

  const create = () => setEditing({ job_type: 'INTERNSHIP', modality: 'ONSITE', is_active: true, careers: [] });

  return (
    <>
      <PageHeader
        title="Empleos y prácticas"
        subtitle="Revisa las que llegan de Multitrabajos y publica las tuyas."
        actions={<Button variant="primary" onClick={create}>+ Nueva oferta</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={view}
          onChange={changeView}
          options={[
            { value: 'REVIEW', label: 'Por aprobar', count: count('REVIEW') },
            { value: 'LIVE', label: 'Publicadas', count: count('LIVE') },
            { value: 'OFF', label: 'Vencidas o apagadas', count: count('OFF') },
          ]}
        />
        <SearchInput value={search} onChange={(v) => { setSearch(v); setOpened(false); }} placeholder="Buscar puesto o empresa" />
      </div>

      {jobs.error ? (
        <ErrorBox error={jobs.error} onRetry={jobs.reload} />
      ) : !jobs.data ? (
        <Spinner />
      ) : !job ? (
        <Card className="px-6 py-16 text-center">
          <p className="font-medium text-stone-900">{term ? 'Ninguna oferta coincide' : NOTHING[view].title}</p>
          <p className="mt-1 text-sm text-stone-500">{term ? 'Prueba con otra palabra o cambia de pestaña.' : NOTHING[view].body}</p>
        </Card>
      ) : (
        <div className="items-start gap-5 xl:grid xl:grid-cols-[320px_minmax(0,1fr)]">
          <Card className={`overflow-y-auto xl:sticky xl:top-6 xl:block xl:max-h-[calc(100vh-3rem)] ${opened ? 'hidden' : ''}`}>
            <JobList jobs={rows} selectedId={job.id} onSelect={(j) => select(j.id)} />
          </Card>
          <div className={`min-w-0 xl:block ${opened ? '' : 'hidden'}`}>
            <Button variant="ghost" size="sm" className="mb-2 xl:hidden" onClick={() => setOpened(false)}>← Volver a la lista</Button>
            <Card>
              {view === 'REVIEW' ? (
                <JobReview
                  // Starts again with each offer, and when it was changed in the form.
                  key={[job.id, job.title, job.company, job.location].join('|')}
                  job={job}
                  busy={busy}
                  onApprove={(changes) =>
                    patch(job, { ...changes, is_active: true, needs_review: false, expires_at: in30Days() }, 'APPROVE', 'Oferta publicada por 30 días.')
                  }
                  onDiscard={() => remove(job)}
                  onEdit={(changes) => setEditing({ ...job, ...changes })}
                />
              ) : (
                <JobDetails
                  job={job}
                  busy={busy}
                  onEdit={() => setEditing(job)}
                  onTurnOff={() => patch(job, { is_active: false }, 'DISABLE', 'Oferta apagada.')}
                  onRenew={() => patch(job, { is_active: true, expires_at: in30Days() }, 'RENEW', 'Publicada por 30 días más.')}
                  onRemove={() => remove(job)}
                />
              )}
            </Card>
          </div>
        </div>
      )}
      {editing && <JobForm initial={editing} onClose={() => setEditing(null)} onSaved={jobs.reload} />}
    </>
  );
}

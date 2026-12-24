import type { ReactNode } from 'react';
import { JOB_MODALITIES, formatDate } from '../../lib/format';
import { isWebLink, jobLook, jobStatus, jobView, type Job } from '../../lib/jobs';
import { Badge, Button } from '../ui';
import { JobFlyer } from './JobFlyer';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-stone-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-stone-900 [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

/** A published, expired or turned off offer. */
export function JobDetails({ job, busy, onEdit, onTurnOff, onRenew, onRemove }: {
  job: Job;
  busy: boolean;
  onEdit: () => void;
  onTurnOff: () => void;
  onRenew: () => void;
  onRemove: () => void;
}) {
  const status = jobStatus(job);
  const live = jobView(job) === 'LIVE';
  return (
    <div>
      <div className="border-b border-stone-200 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status.tone}>{status.text}</Badge>
          {job.is_featured && <Badge tone="gold">Destacada</Badge>}
        </div>
        <h2 className="mt-2 text-lg font-semibold leading-snug text-stone-900 [overflow-wrap:anywhere]">{job.title}</h2>
        <p className="text-sm text-stone-600">{job.company}{job.location ? ` · ${job.location}` : ''}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant={live ? 'primary' : 'secondary'} disabled={busy} onClick={onEdit}>Editar</Button>
          {live ? (
            <Button disabled={busy} onClick={onTurnOff}>Apagar</Button>
          ) : (
            <Button variant="primary" className="-order-1" disabled={busy} onClick={onRenew}>Publicar 30 días más</Button>
          )}
          <Button variant="ghost" className="text-red-600!" disabled={busy} onClick={onRemove}>Borrar</Button>
        </div>
      </div>
      <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <div>
          <h3 className="mb-3 text-sm font-medium text-stone-700">{live ? 'Así se ve en la app' : 'Así se veía en la app'}</h3>
          <JobFlyer job={job} />
        </div>
        <dl className="content-start space-y-4">
          <Fact label="Vence">{job.expires_at ? formatDate(job.expires_at, false) : 'Sin vencimiento'}</Fact>
          <Fact label="Tipo">{jobLook(job.job_type).label}</Fact>
          {!job.source_name && <Fact label="Modalidad">{JOB_MODALITIES[job.modality] ?? job.modality}</Fact>}
          <Fact label="Carreras">{job.careers?.length ? job.careers.join(', ') : 'Todas'}</Fact>
          <Fact label="Se postula en">
            {isWebLink(job.apply_url) ? (
              <a href={job.apply_url} target="_blank" rel="noreferrer" className="underline">
                {job.source_name ? `Aviso en ${job.source_name}` : new URL(job.apply_url).hostname}
              </a>
            ) : (
              job.apply_url ?? job.contact_email ?? '—'
            )}
          </Fact>
          <Fact label="Cargada">{formatDate(job.created_at, false)}</Fact>
        </dl>
      </div>
    </div>
  );
}

import { useState } from 'react';
import type { Job } from '../pages/Jobs';
import { JOB_MODALITIES } from '../lib/format';
import { Button, Field, Input, Modal } from './ui';

// Same words and paper as the app: src/features/jobs/domain (job.entity.ts, job-look.ts).
const NIGHT = '#17153B';
const LOOKS: Record<string, { label: string; color: string; ink: string }> = {
  INTERNSHIP: { label: 'Pasantía', color: '#FFC629', ink: NIGHT },
  PART_TIME: { label: 'Medio tiempo', color: '#79C8F5', ink: NIGHT },
  FULL_TIME: { label: 'Tiempo completo', color: '#0B4A33', ink: '#FFFFFF' },
  FREELANCE: { label: 'Freelance', color: '#FFA9C6', ink: NIGHT },
};

const isWeb = (url: string | null): url is string => /^https:\/\//i.test(url ?? '');

/** The flyer as a student sees it once opened. Mirrors the app's JobCard. */
function Flyer({ job }: { job: Job }) {
  const look = LOOKS[job.job_type] ?? LOOKS.FREELANCE;
  const facts = [
    look.label,
    job.source_name ? null : (JOB_MODALITIES[job.modality] ?? job.modality).toLowerCase(),
    job.location,
    job.source_name ? `vía ${job.source_name}` : null,
  ].filter(Boolean).join(', ');
  return (
    <div style={{ color: look.ink }}>
      <div className="rounded-tl rounded-tr-[34px] p-5 [overflow-wrap:anywhere]" style={{ backgroundColor: look.color }}>
        <div className="flex gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold">
              {job.company || 'Falta la empresa'}{job.is_featured ? ' · Destacado' : ''}
            </div>
            <div className="mt-1.5 text-[28px] font-extrabold leading-none tracking-tight">{job.title}</div>
          </div>
          {job.company_logo && <img src={job.company_logo} alt="" className="h-[52px] w-[52px] rounded bg-white object-cover" />}
        </div>
        {job.salary && <div className="mt-3 text-xl font-extrabold">{job.salary}</div>}
        <div className="mt-2 text-sm font-bold">{facts}</div>
        <p className="mt-2 whitespace-pre-line text-[15px] leading-[21px]">{job.description}</p>
        {job.careers?.length > 0 && <div className="mt-2 text-sm font-bold">Carreras: {job.careers.join(', ')}</div>}
      </div>
      <div className="mt-0.5 flex h-[92px] gap-0.5" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex min-w-0 flex-1 items-center justify-center rounded-b-sm" style={{ backgroundColor: look.color }}>
            <span className="-rotate-90 text-[15px] font-bold">Postular</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** What the student will see next to the original ad, to decide without leaving the panel. */
export default function JobPreview({ job, onClose, onApprove, onDiscard }: {
  job: Job;
  onClose: () => void;
  onApprove: (changes: Pick<Job, 'title' | 'company' | 'location'>) => Promise<boolean>;
  onDiscard: () => void;
}) {
  const [title, setTitle] = useState(job.title);
  const [company, setCompany] = useState(job.company);
  const [location, setLocation] = useState(job.location ?? '');
  const [busy, setBusy] = useState(false);
  const review = job.needs_review;
  const changes = { title: title.trim(), company: company.trim(), location: location.trim() || null };
  const ad = isWeb(job.source_url) ? job.source_url : null;

  const approve = async () => {
    setBusy(true);
    if (await onApprove(changes)) onClose();
    else setBusy(false);
  };

  return (
    <Modal
      open
      wide={ad ? 'xl' : false}
      title="Vista previa"
      onClose={onClose}
      footer={
        review ? (
          <>
            <Button variant="ghost" className="mr-auto text-red-600!" disabled={busy} onClick={onDiscard}>Descartar</Button>
            <Button onClick={onClose}>Cerrar</Button>
            <Button variant="primary" disabled={busy || !changes.title || !changes.company} onClick={approve}>Aprobar y publicar</Button>
          </>
        ) : (
          <Button onClick={onClose}>Cerrar</Button>
        )
      }
    >
      <div className={ad ? 'grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]' : ''}>
        <div className="space-y-4">
          {review && (
            <div className="space-y-3">
              <Field label="Puesto"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
              <Field label="Empresa" hint={changes.company ? undefined : 'Búscala en el aviso. Hace falta para publicar.'}>
                <Input value={company} onChange={(e) => setCompany(e.target.value)} />
              </Field>
              <Field label="Ubicación"><Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Quito" /></Field>
            </div>
          )}
          <h3 className="text-sm font-medium text-stone-700">Así la verá el estudiante</h3>
          <Flyer job={{ ...job, ...changes }} />
        </div>
        {ad && (
          <div className="flex min-w-0 flex-col">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <h3 className="font-medium text-stone-700">Aviso original</h3>
              <a href={ad} target="_blank" rel="noreferrer" className="text-stone-600 underline">
                ¿No carga? Ábrelo en {job.source_name ?? 'otra pestaña'}
              </a>
            </div>
            {/* Without allow-top-navigation, the ad can't take the panel to another page. */}
            <iframe
              src={ad}
              title="Aviso original"
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
              referrerPolicy="no-referrer"
              className="h-[70vh] w-full rounded-lg border border-stone-200 bg-stone-50"
            />
          </div>
        )}
      </div>
    </Modal>
  );
}

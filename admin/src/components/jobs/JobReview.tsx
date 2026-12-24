import { useState, type FormEvent } from 'react';
import { isWebLink, type Job } from '../../lib/jobs';
import { Button, Field, Input, Tabs } from '../ui';
import { JobFlyer } from './JobFlyer';

export type ReviewChanges = Pick<Job, 'title' | 'company' | 'location'>;

/** An offer brought from another website: read the ad, complete what is missing, decide. */
export function JobReview({ job, busy, onApprove, onDiscard, onEdit }: {
  job: Job;
  busy: boolean;
  onApprove: (changes: ReviewChanges) => void;
  onDiscard: () => void;
  onEdit: (changes: ReviewChanges) => void;
}) {
  const [title, setTitle] = useState(job.title);
  const [company, setCompany] = useState(job.company);
  const [location, setLocation] = useState(job.location ?? '');
  const ad = isWebLink(job.source_url) ? job.source_url : null;
  const [show, setShow] = useState<'AD' | 'APP'>(ad ? 'AD' : 'APP');

  const changes: ReviewChanges = { title: title.trim(), company: company.trim(), location: location.trim() || null };
  const ready = !!changes.title && !!changes.company;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ready && !busy) onApprove(changes);
  };

  return (
    <div>
      <form onSubmit={submit} className="border-b border-stone-200 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Puesto" className="sm:col-span-2"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Empresa" hint={changes.company ? undefined : 'Complétala para poder publicar. Suele estar al final del puesto o en el aviso.'}>
            <Input value={company} onChange={(e) => setCompany(e.target.value)} />
          </Field>
          <Field label="Ubicación"><Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Quito" /></Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button type="submit" variant="primary" disabled={busy || !ready}>Aprobar y publicar</Button>
          <Button type="button" disabled={busy} onClick={() => onEdit(changes)}>Editar todo</Button>
          <Button type="button" variant="ghost" className="text-red-600!" disabled={busy} onClick={onDiscard}>Descartar</Button>
          <span className="ml-auto text-xs text-stone-500">Se publica por 30 días</span>
        </div>
      </form>

      <div className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          {ad ? (
            <Tabs
              value={show}
              onChange={setShow}
              options={[{ value: 'AD', label: 'Aviso original' }, { value: 'APP', label: 'Así se verá en la app' }]}
            />
          ) : (
            <h3 className="text-sm font-medium text-stone-700">Así se verá en la app</h3>
          )}
          {ad && (
            <a href={ad} target="_blank" rel="noreferrer" className="text-sm text-stone-600 underline hover:text-stone-900">
              ¿No carga? Ábrelo en {job.source_name ?? 'otra pestaña'}
            </a>
          )}
        </div>
        {/* Hidden, not removed, so the ad doesn't load again when going back to it.
            Without allow-top-navigation, it can't take the panel to another page. */}
        {ad && (
          <iframe
            src={ad}
            title="Aviso original"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
            referrerPolicy="no-referrer"
            className={`h-[65vh] min-h-96 w-full rounded-lg border border-stone-200 bg-stone-50 ${show === 'AD' ? '' : 'hidden'}`}
          />
        )}
        {show === 'APP' && (
          <div className="flex justify-center rounded-lg bg-stone-100 px-4 py-8">
            <JobFlyer job={{ ...job, ...changes }} />
          </div>
        )}
      </div>
    </div>
  );
}

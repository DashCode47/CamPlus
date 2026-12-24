import { closing, jobLook, jobStatus, jobView, type Job } from '../../lib/jobs';

/** The offers of a tab. The scrap of paper has the color the offer has in the app. */
export function JobList({ jobs, selectedId, onSelect }: { jobs: Job[]; selectedId?: string; onSelect: (j: Job) => void }) {
  return (
    <ul className="divide-y divide-stone-100">
      {jobs.map((j) => {
        const look = jobLook(j.job_type);
        const status = jobStatus(j);
        const selected = j.id === selectedId;
        // Only what the tab doesn't say already.
        const view = jobView(j);
        const note = view === 'REVIEW' ? null : view === 'LIVE' ? closing(j.expires_at)?.text ?? 'Sin vencimiento' : status.text;
        return (
          <li key={j.id}>
            <button
              onClick={() => onSelect(j)}
              aria-current={selected || undefined}
              className={`flex w-full items-start gap-3 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600 ${
                selected ? 'xl:bg-brand-50' : ''
              } hover:bg-stone-50`}
            >
              {j.company_logo ? (
                <img src={j.company_logo} alt="" className="h-9 w-9 shrink-0 rounded-sm rounded-tr-xl object-cover" />
              ) : (
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm rounded-tr-xl text-sm font-bold"
                  style={{ backgroundColor: look.color, color: look.ink }}
                >
                  {j.company.trim().charAt(0).toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-medium leading-snug text-stone-900">{j.title}</span>
                <span className="mt-0.5 block truncate text-xs text-stone-500">
                  {j.company || <span className="font-medium text-amber-700">Falta la empresa</span>}
                  {j.location ? ` · ${j.location}` : ''}
                </span>
                {note && (
                  <span className={`mt-1 block text-xs ${status.tone === 'amber' ? 'font-medium text-amber-700' : 'text-stone-500'}`}>
                    {look.label} · {note}{j.is_featured ? ' · Destacada' : ''}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

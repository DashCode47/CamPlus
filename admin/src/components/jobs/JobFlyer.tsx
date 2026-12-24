import { JOB_MODALITIES } from '../../lib/format';
import { closing, jobLook, type Job } from '../../lib/jobs';

type FlyerJob = Pick<
  Job,
  'title' | 'company' | 'company_logo' | 'description' | 'job_type' | 'modality' | 'location' | 'salary' | 'careers' | 'is_featured' | 'expires_at' | 'source_name'
>;

/** The flyer as a student sees it once opened. Mirrors the app's JobCard. */
export function JobFlyer({ job }: { job: FlyerJob }) {
  const look = jobLook(job.job_type);
  const facts = [
    look.label,
    job.source_name ? null : (JOB_MODALITIES[job.modality] ?? job.modality).toLowerCase(),
    job.location,
    job.source_name ? `vía ${job.source_name}` : null,
  ].filter(Boolean).join(', ');
  const closes = closing(job.expires_at);
  return (
    <div className="w-full max-w-[360px]" style={{ color: look.ink }}>
      <div className="rounded-tl rounded-tr-[34px] p-5 [overflow-wrap:anywhere]" style={{ backgroundColor: look.color }}>
        <div className="flex gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold">
              {job.company || 'Falta la empresa'}{job.is_featured ? ' · Destacado' : ''}
            </div>
            <div className="mt-1.5 text-[28px] font-extrabold leading-none tracking-tight">{job.title || 'Puesto'}</div>
          </div>
          {job.company_logo && <img src={job.company_logo} alt="" className="h-[52px] w-[52px] rounded rounded-tr-[20px] bg-white object-cover" />}
        </div>
        {job.salary && <div className="mt-3 text-xl font-extrabold">{job.salary}</div>}
        <div className="mt-2 text-sm font-bold">{facts}</div>
        <p className="mt-2 whitespace-pre-line text-[15px] leading-[21px]">{job.description || 'Descripción'}</p>
        {job.careers?.length > 0 && <div className="mt-2 text-sm font-bold">Carreras: {job.careers.join(', ')}</div>}
        {closes && <div className="mt-2 text-sm font-bold">{closes.text}</div>}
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

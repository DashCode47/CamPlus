import { useState } from 'react';
import { supabase, unwrap, logAction } from '../lib/supabase';
import { JOB_MODALITIES, JOB_TYPES, formatDate } from '../lib/format';
import {
  Badge,
  Button,
  Card,
  Check,
  Empty,
  ErrorBox,
  Field,
  ImageField,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  Table,
  Tabs,
  Td,
  Textarea,
  Thumb,
  useAction,
  useConfirm,
  useLoader,
} from '../components/ui';
import JobPreview from '../components/JobPreview';

export type Job = {
  id: string;
  title: string;
  company: string;
  company_logo: string | null;
  description: string;
  job_type: string;
  modality: string;
  location: string | null;
  salary: string | null;
  careers: string[];
  apply_url: string | null;
  contact_email: string | null;
  is_featured: boolean;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
  source_name: string | null;
  source_url: string | null;
  needs_review: boolean;
};

const in30Days = () => new Date(Date.now() + 30 * 86400000).toISOString();

const live = (j: Job) => j.is_active && (!j.expires_at || new Date(j.expires_at).getTime() > Date.now());

type View = 'REVIEW' | 'LIVE' | 'OFF';
const viewOf = (j: Job): View => (j.needs_review ? 'REVIEW' : live(j) ? 'LIVE' : 'OFF');

export default function Jobs() {
  const jobs = useLoader(async () =>
    unwrap(await supabase.from('job_postings').select('*').order('created_at', { ascending: false })) as Job[],
  );
  const [view, setView] = useState<View>('LIVE');
  const [editing, setEditing] = useState<Partial<Job> | null>(null);
  const [previewing, setPreviewing] = useState<Job | null>(null);
  const { run } = useAction();
  const confirm = useConfirm();

  const rows = (jobs.data ?? []).filter((j) => viewOf(j) === view);

  const count = (v: View) => (jobs.data ? jobs.data.filter((j) => viewOf(j) === v).length : null);

  const approve = (j: Job, changes: Partial<Job> = {}) =>
    patch(j, { ...changes, is_active: true, needs_review: false, expires_at: in30Days() }, 'APPROVE', 'Oferta publicada por 30 días.');

  const patch = async (j: Job, p: Partial<Job>, action: string, ok: string) => {
    const done = await run(async () => {
      unwrap(await supabase.from('job_postings').update(p).eq('id', j.id));
      await logAction(action, 'JOB', j.id, { title: p.title ?? j.title, company: p.company ?? j.company });
    }, ok);
    if (done) jobs.reload();
    return done;
  };

  const remove = async (j: Job) => {
    if (!(await confirm({ title: 'Borrar oferta', body: `${j.title} — ${j.company}`, confirmText: 'Borrar', danger: true }))) return;
    if (
      await run(async () => {
        unwrap(await supabase.from('job_postings').delete().eq('id', j.id));
        await logAction('DELETE', 'JOB', j.id, { title: j.title });
      }, 'Oferta borrada.')
    )
      jobs.reload();
  };

  return (
    <>
      <PageHeader
        title="Empleos y prácticas"
        subtitle="Las ofertas vencen solas en la fecha indicada."
        actions={<Button variant="primary" onClick={() => setEditing({ job_type: 'INTERNSHIP', modality: 'ONSITE', is_active: true, careers: [] })}>+ Nueva oferta</Button>}
      />
      <div className="mb-4">
        <Tabs
          value={view}
          onChange={setView}
          options={[
            { value: 'REVIEW', label: 'Por aprobar', count: count('REVIEW') },
            { value: 'LIVE', label: 'Publicadas', count: count('LIVE') },
            { value: 'OFF', label: 'Vencidas o apagadas', count: count('OFF') },
          ]}
        />
      </div>
      <Card>
        {jobs.error ? (
          <div className="p-4"><ErrorBox error={jobs.error} onRetry={jobs.reload} /></div>
        ) : !jobs.data ? (
          <div className="px-4"><Spinner /></div>
        ) : rows.length === 0 ? (
          <Empty>No hay ofertas aquí.</Empty>
        ) : (
          <Table head={['Oferta', 'Tipo', 'Carreras', 'Vence', '']}>
            {rows.map((j) => (
              <tr key={j.id} className="hover:bg-stone-50">
                <Td>
                  <div className="flex items-center gap-3">
                    <Thumb src={j.company_logo} />
                    <div>
                      <div className="flex items-center gap-2 font-medium">
                        {j.title} {j.is_featured && <Badge tone="gold">Destacada</Badge>}
                      </div>
                      <div className="text-xs text-stone-500">
                        {j.company || <span className="text-amber-700">Falta la empresa</span>}
                        {j.location ? ` · ${j.location}` : ''}
                        {j.source_url && (
                          <>
                            {' · '}
                            <a href={j.source_url} target="_blank" rel="noreferrer" className="underline">Abrir aviso en {j.source_name}</a>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </Td>
                <Td className="whitespace-nowrap text-stone-600">
                  {JOB_TYPES[j.job_type] ?? j.job_type}{j.source_name ? '' : ` · ${JOB_MODALITIES[j.modality] ?? j.modality}`}
                </Td>
                <Td className="text-stone-600">{j.careers?.length ? j.careers.join(', ') : 'Todas'}</Td>
                <Td className="whitespace-nowrap text-stone-600">{j.expires_at ? formatDate(j.expires_at, false) : 'Sin vencimiento'}</Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    {view === 'REVIEW' && (
                      <Button size="sm" variant="primary" onClick={() => (j.company.trim() ? approve(j) : setPreviewing(j))}>Aprobar</Button>
                    )}
                    <Button size="sm" onClick={() => setPreviewing(j)}>Vista previa</Button>
                    {view === 'OFF' && (
                      <Button
                        size="sm"
                        onClick={() =>
                          patch(j, { is_active: true, expires_at: in30Days() }, 'RENEW', 'Renovada por 30 días.')
                        }
                      >
                        Renovar 30 días
                      </Button>
                    )}
                    {view === 'LIVE' && (
                      <Button size="sm" variant="ghost" onClick={() => patch(j, { is_active: false }, 'DISABLE', 'Oferta apagada.')}>Apagar</Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setEditing(j)}>Editar</Button>
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(j)}>{view === 'REVIEW' ? 'Descartar' : 'Borrar'}</Button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {previewing && (
        <JobPreview
          job={previewing}
          onClose={() => setPreviewing(null)}
          onApprove={(changes) => approve(previewing, changes)}
          onDiscard={() => { setPreviewing(null); remove(previewing); }}
        />
      )}
      {editing && <JobForm initial={editing} onClose={() => setEditing(null)} onSaved={jobs.reload} />}
    </>
  );
}

function JobForm({ initial, onClose, onSaved }: { initial: Partial<Job>; onClose: () => void; onSaved: () => void }) {
  const defaultExpiry = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const [f, setF] = useState({
    title: initial.title ?? '',
    company: initial.company ?? '',
    company_logo: initial.company_logo ?? '',
    description: initial.description ?? '',
    job_type: initial.job_type ?? 'INTERNSHIP',
    modality: initial.modality ?? 'ONSITE',
    location: initial.location ?? '',
    salary: initial.salary ?? '',
    careers: (initial.careers ?? []).join(', '),
    apply_url: initial.apply_url ?? '',
    contact_email: initial.contact_email ?? '',
    is_featured: initial.is_featured ?? false,
    is_active: initial.is_active ?? true,
    expires_at: initial.id ? (initial.expires_at ? initial.expires_at.slice(0, 10) : '') : defaultExpiry,
  });
  const set = (k: keyof typeof f, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  const { run, busy } = useAction();

  const save = async () => {
    const payload = {
      title: f.title.trim(),
      company: f.company.trim(),
      company_logo: f.company_logo.trim() || null,
      description: f.description.trim(),
      job_type: f.job_type,
      modality: f.modality,
      location: f.location.trim() || null,
      salary: f.salary.trim() || null,
      careers: f.careers.split(',').map((c) => c.trim()).filter(Boolean),
      apply_url: f.apply_url.trim() || null,
      contact_email: f.contact_email.trim() || null,
      is_featured: f.is_featured,
      is_active: f.is_active,
      // Published from the form: it was reviewed.
      ...(f.is_active ? { needs_review: false } : {}),
      expires_at: f.expires_at ? new Date(`${f.expires_at}T23:59:59`).toISOString() : null,
    };
    if (!payload.title || !payload.company || !payload.description) throw new Error('Completa puesto, empresa y descripción.');
    if (!payload.apply_url && !payload.contact_email) throw new Error('Agrega un enlace para postular o un correo de contacto.');
    if (initial.id) {
      unwrap(await supabase.from('job_postings').update(payload).eq('id', initial.id));
      await logAction('EDIT', 'JOB', initial.id, { title: payload.title });
    } else {
      const row = unwrap(await supabase.from('job_postings').insert(payload).select('id').single()) as { id: string };
      await logAction('CREATE', 'JOB', row.id, { title: payload.title, company: payload.company });
    }
  };

  return (
    <Modal
      open
      wide
      title={initial.id ? 'Editar oferta' : 'Nueva oferta'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={busy} onClick={async () => { if (await run(save, 'Oferta guardada.')) { onSaved(); onClose(); } }}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Puesto"><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
        <Field label="Empresa"><Input value={f.company} onChange={(e) => set('company', e.target.value)} /></Field>
        <Field label="Descripción" className="sm:col-span-2"><Textarea value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
        <Field label="Tipo">
          <Select value={f.job_type} onChange={(e) => set('job_type', e.target.value)}>
            {Object.entries(JOB_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <Field label="Modalidad">
          <Select value={f.modality} onChange={(e) => set('modality', e.target.value)}>
            {Object.entries(JOB_MODALITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <Field label="Ubicación"><Input value={f.location} onChange={(e) => set('location', e.target.value)} placeholder="Sangolquí" /></Field>
        <Field label="Sueldo"><Input value={f.salary} onChange={(e) => set('salary', e.target.value)} placeholder="$450/mes o A convenir" /></Field>
        <Field label="Carreras" hint="Separadas por coma. Vacío = todas." className="sm:col-span-2">
          <Input value={f.careers} onChange={(e) => set('careers', e.target.value)} placeholder="Software, TI" />
        </Field>
        <Field label="Enlace para postular"><Input type="url" value={f.apply_url} onChange={(e) => set('apply_url', e.target.value)} /></Field>
        <Field label="Correo de contacto"><Input type="email" value={f.contact_email} onChange={(e) => set('contact_email', e.target.value)} /></Field>
        <Field label="Vence" hint="Vacío = sin vencimiento"><Input type="date" value={f.expires_at} onChange={(e) => set('expires_at', e.target.value)} /></Field>
        <div className="flex flex-col justify-end gap-2 pb-1">
          <Check label="Destacada" checked={f.is_featured} onChange={(v) => set('is_featured', v)} />
          <Check label="Publicada" checked={f.is_active} onChange={(v) => set('is_active', v)} />
        </div>
        <div className="sm:col-span-2">
          <ImageField label="Logo de la empresa" value={f.company_logo} onChange={(v) => set('company_logo', v)} folder="jobs" />
        </div>
      </div>
    </Modal>
  );
}

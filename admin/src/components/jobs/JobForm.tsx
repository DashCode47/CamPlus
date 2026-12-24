import { useState, type ReactNode } from 'react';
import { supabase, unwrap, logAction } from '../../lib/supabase';
import { JOB_MODALITIES, JOB_TYPES, toLocalInput } from '../../lib/format';
import { in30Days, jobLook, type Job } from '../../lib/jobs';
import { Button, Check, Field, ImageField, Input, Modal, Select, Textarea, useAction } from '../ui';
import { JobFlyer } from './JobFlyer';

/** Local calendar day of a moment, for the date field, and the end of that day. */
const day = (iso?: string | null) => toLocalInput(iso).slice(0, 10);
const endOf = (date: string) => {
  const d = new Date(`${date}T23:59:59`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

/** Create or edit an offer, with the flyer changing as you write. */
export function JobForm({ initial, onClose, onSaved }: { initial: Partial<Job>; onClose: () => void; onSaved: () => void }) {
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
    expires_at: day(initial.id && !initial.needs_review ? initial.expires_at : in30Days()),
  });
  const set = (k: keyof typeof f, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  const { run, busy } = useAction();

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
    expires_at: endOf(f.expires_at),
  };

  const save = async () => {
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
      wide="xl"
      title={initial.id ? 'Editar oferta' : 'Nueva oferta'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={busy} onClick={async () => { if (await run(save, 'Oferta guardada.')) { onSaved(); onClose(); } }}>
            {f.is_active ? 'Guardar y publicar' : 'Guardar sin publicar'}
          </Button>
        </>
      }
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-7">
          <Section title="La oferta">
            <Field label="Puesto"><Input value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Pasante de contabilidad" /></Field>
            <Field label="Empresa"><Input value={f.company} onChange={(e) => set('company', e.target.value)} /></Field>
            <Field label="Descripción" className="sm:col-span-2">
              <Textarea value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="Qué hará, horario y requisitos" />
            </Field>
            <Field label="Tipo">
              <Select value={f.job_type} onChange={(e) => set('job_type', e.target.value)}>
                {Object.keys(JOB_TYPES).map((k) => <option key={k} value={k}>{jobLook(k).label}</option>)}
              </Select>
            </Field>
            <Field label="Sueldo"><Input value={f.salary} onChange={(e) => set('salary', e.target.value)} placeholder="$450/mes o A convenir" /></Field>
            <Field label="Modalidad">
              <Select value={f.modality} onChange={(e) => set('modality', e.target.value)}>
                {Object.entries(JOB_MODALITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <Field label="Ubicación"><Input value={f.location} onChange={(e) => set('location', e.target.value)} placeholder="Sangolquí" /></Field>
            <Field label="Carreras" hint="Separadas por coma. Vacío = todas." className="sm:col-span-2">
              <Input value={f.careers} onChange={(e) => set('careers', e.target.value)} placeholder="Software, TI" />
            </Field>
            <div className="sm:col-span-2">
              <ImageField label="Logo de la empresa" value={f.company_logo} onChange={(v) => set('company_logo', v)} folder="jobs" />
            </div>
          </Section>
          <Section title="Cómo postular" hint="Con uno basta. Si pones los dos, se abre el enlace.">
            <Field label="Enlace"><Input type="url" value={f.apply_url} onChange={(e) => set('apply_url', e.target.value)} placeholder="https://…" /></Field>
            <Field label="Correo"><Input type="email" value={f.contact_email} onChange={(e) => set('contact_email', e.target.value)} /></Field>
          </Section>
          <Section title="Publicación">
            <Field label="Vence" hint="Vacío = sin vencimiento"><Input type="date" value={f.expires_at} onChange={(e) => set('expires_at', e.target.value)} /></Field>
            <div className="space-y-3 sm:pt-6">
              <Check label="Publicada" hint="Los estudiantes la ven" checked={f.is_active} onChange={(v) => set('is_active', v)} />
              <Check label="Destacada" hint="Aparece primero" checked={f.is_featured} onChange={(v) => set('is_featured', v)} />
            </div>
          </Section>
        </div>
        <div>
          <div className="lg:sticky lg:top-6">
            <h3 className="mb-3 text-sm font-semibold text-stone-900">Así se verá en la app</h3>
            <JobFlyer job={{ ...payload, source_name: initial.source_name ?? null }} />
          </div>
        </div>
      </div>
    </Modal>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-sm font-semibold text-stone-900">{title}</h3>
      {hint && <p className="text-xs text-stone-500">{hint}</p>}
      <div className="mt-3 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

import { useState } from 'react';
import { supabase, unwrap, logAction } from '../lib/supabase';
import { ACADEMIC_KINDS, formatDate } from '../lib/format';
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  Table,
  Tabs,
  Td,
  useAction,
  useConfirm,
  useLoader,
} from '../components/ui';

type AcademicDate = {
  id: string;
  title: string;
  kind: string;
  starts_on: string;
  ends_on: string;
  period: string;
  source_url: string | null;
};

const OFFICIAL = 'https://www.espe.edu.ec/calendarios-academicos/';
/** Today in Ecuador, YYYY-MM-DD. */
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' });

export default function AcademicCalendar() {
  const dates = useLoader(async () =>
    unwrap(await supabase.from('academic_dates').select('*').order('starts_on').order('ends_on')) as AcademicDate[],
  );
  const [view, setView] = useState<'NEXT' | 'PAST'>('NEXT');
  const [editing, setEditing] = useState<Partial<AcademicDate> | null>(null);
  const { run } = useAction();
  const confirm = useConfirm();

  const past = (d: AcademicDate) => d.ends_on < today();
  const rows = (dates.data ?? []).filter((d) => past(d) === (view === 'PAST'));

  const remove = async (d: AcademicDate) => {
    if (!(await confirm({ title: 'Borrar fecha', body: d.title, confirmText: 'Borrar', danger: true }))) return;
    const ok = await run(async () => {
      unwrap(await supabase.from('academic_dates').delete().eq('id', d.id));
      await logAction('DELETE', 'ACADEMIC_DATE', d.id, { title: d.title });
    }, 'Fecha borrada.');
    if (ok) dates.reload();
  };

  return (
    <>
      <PageHeader
        title="Calendario académico"
        subtitle={
          <>
            Se ve en la app, en Mi horario. Cárgalo cada semestre desde el{' '}
            <a href={OFFICIAL} target="_blank" rel="noreferrer" className="underline">calendario oficial</a>.
          </>
        }
        actions={<Button variant="primary" onClick={() => setEditing({})}>+ Nueva fecha</Button>}
      />
      <div className="mb-4">
        <Tabs
          value={view}
          onChange={setView}
          options={[
            { value: 'NEXT', label: 'Próximas', count: dates.data ? dates.data.filter((d) => !past(d)).length : null },
            { value: 'PAST', label: 'Pasadas', count: dates.data ? dates.data.filter(past).length : null },
          ]}
        />
      </div>
      <Card>
        {dates.error ? (
          <div className="p-4"><ErrorBox error={dates.error} onRetry={dates.reload} /></div>
        ) : !dates.data ? (
          <div className="px-4"><Spinner /></div>
        ) : rows.length === 0 ? (
          <Empty>No hay fechas aquí.</Empty>
        ) : (
          <Table head={['Fecha', 'Tipo', 'Desde', 'Hasta', 'Período', '']}>
            {rows.map((d) => (
              <tr key={d.id} className="hover:bg-stone-50">
                <Td className="font-medium">{d.title}</Td>
                <Td><Badge>{ACADEMIC_KINDS[d.kind] ?? d.kind}</Badge></Td>
                <Td className="whitespace-nowrap text-stone-600">{formatDate(d.starts_on, false)}</Td>
                <Td className="whitespace-nowrap text-stone-600">{formatDate(d.ends_on, false)}</Td>
                <Td className="whitespace-nowrap text-stone-600">{d.period}</Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(d)}>Editar</Button>
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(d)}>Borrar</Button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {editing && <DateForm initial={editing} onClose={() => setEditing(null)} onSaved={dates.reload} />}
    </>
  );
}

function DateForm({ initial, onClose, onSaved }: { initial: Partial<AcademicDate>; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    title: initial.title ?? '',
    kind: initial.kind ?? 'CLASSES',
    starts_on: initial.starts_on ?? '',
    ends_on: initial.ends_on ?? '',
    period: initial.period ?? '',
  });
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));
  const { run, busy } = useAction();

  const save = async () => {
    const payload = {
      ...f,
      title: f.title.trim(),
      period: f.period.trim(),
      ends_on: f.ends_on || f.starts_on,
      source_url: initial.source_url ?? OFFICIAL,
    };
    if (!payload.title || !payload.starts_on || !payload.period) throw new Error('Completa nombre, fecha de inicio y período.');
    if (payload.ends_on < payload.starts_on) throw new Error('La fecha final es anterior al inicio.');
    if (initial.id) {
      unwrap(await supabase.from('academic_dates').update(payload).eq('id', initial.id));
      await logAction('EDIT', 'ACADEMIC_DATE', initial.id, { title: payload.title });
    } else {
      const row = unwrap(await supabase.from('academic_dates').insert(payload).select('id').single()) as { id: string };
      await logAction('CREATE', 'ACADEMIC_DATE', row.id, { title: payload.title });
    }
  };

  return (
    <Modal
      open
      title={initial.id ? 'Editar fecha' : 'Nueva fecha'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={busy} onClick={async () => { if (await run(save, 'Fecha guardada.')) { onSaved(); onClose(); } }}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" className="sm:col-span-2"><Input value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Feriado de Carnaval" /></Field>
        <Field label="Desde"><Input type="date" value={f.starts_on} onChange={(e) => set('starts_on', e.target.value)} /></Field>
        <Field label="Hasta" hint="Vacío = un solo día"><Input type="date" value={f.ends_on} onChange={(e) => set('ends_on', e.target.value)} /></Field>
        <Field label="Tipo" hint="Feriado y Vacaciones avisan que no hay clases.">
          <Select value={f.kind} onChange={(e) => set('kind', e.target.value)}>
            {Object.entries(ACADEMIC_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <Field label="Período"><Input value={f.period} onChange={(e) => set('period', e.target.value)} placeholder="SI-2027" /></Field>
      </div>
    </Modal>
  );
}

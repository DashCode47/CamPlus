import { useState } from 'react';
import { supabase, unwrap } from '../lib/supabase';
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  PageHeader,
  Select,
  Spinner,
  Table,
  Td,
  useLoader,
  useToast,
} from '../components/ui';

type Row = {
  entity_type: string;
  entity_id: string;
  impressions: number;
  clicks: number;
  contacts: number;
  unique_users: number;
  ctr_percent: number | null;
};

const TYPES: Record<string, string> = {
  ESTABLISHMENT: 'Negocio',
  PROMOTION: 'Promoción',
  BANNER: 'Banner',
  PRODUCT: 'Producto',
  JOB: 'Empleo',
  EVENT: 'Evento',
};

const SOURCES: Record<string, { table: string; label: (r: Record<string, unknown>) => string; select: string }> = {
  ESTABLISHMENT: { table: 'establishments', select: 'id, name', label: (r) => String(r.name) },
  PROMOTION: {
    table: 'promotions',
    select: 'id, title, establishments(name)',
    label: (r) => `${r.title}${(r.establishments as { name?: string } | null)?.name ? ` · ${(r.establishments as { name: string }).name}` : ''}`,
  },
  BANNER: { table: 'banner', select: 'id, title, sponsorName', label: (r) => `${r.title}${r.sponsorName ? ` · ${r.sponsorName}` : ''}` },
  PRODUCT: { table: 'products', select: 'id, title', label: (r) => String(r.title) },
  JOB: { table: 'job_postings', select: 'id, title, company', label: (r) => `${r.title} · ${r.company}` },
  EVENT: { table: 'events', select: 'id, nombre', label: (r) => String(r.nombre) },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function load(days: number, type: string) {
  const rows = unwrap(
    await supabase.rpc('admin_engagement', { p_days: days, p_entity_type: type || null }),
  ) as Row[];
  const names: Record<string, string> = {};
  await Promise.all(
    Object.entries(SOURCES).map(async ([t, src]) => {
      const ids = rows.filter((r) => r.entity_type === t && UUID.test(r.entity_id)).map((r) => r.entity_id);
      if (!ids.length) return;
      const { data } = await supabase.from(src.table).select(src.select).in('id', ids);
      for (const r of (data ?? []) as unknown as Record<string, unknown>[]) names[`${t}:${r.id}`] = src.label(r);
    }),
  );
  return { rows, names };
}

const fmt = (n: number) => Number(n).toLocaleString('es-EC');

export default function Metrics() {
  const [days, setDays] = useState(30);
  const [type, setType] = useState('');
  const data = useLoader(() => load(days, type), [days, type]);
  const toast = useToast();

  const report = async (r: Row, name: string) => {
    const text = [
      `CamPlus · Resultados de "${name}"`,
      `Últimos ${days} días`,
      '',
      `• Veces que se mostró: ${fmt(r.impressions)}`,
      `• Toques para ver más: ${fmt(r.clicks)}`,
      `• Contactos (WhatsApp, llamada o enlace): ${fmt(r.contacts)}`,
      `• Estudiantes distintos alcanzados: ${fmt(r.unique_users)}`,
      r.ctr_percent != null ? `• Tasa de clics: ${r.ctr_percent} %` : '',
    ]
      .filter((l) => l !== '')
      .join('\n');
    await navigator.clipboard.writeText(text);
    toast('Reporte copiado. Pégalo en WhatsApp o en un correo.');
  };

  return (
    <>
      <PageHeader
        title="Métricas de anuncios"
        subtitle="Impresiones, clics y contactos que registra la app. Úsalas para el reporte a cada cliente."
        actions={
          <>
            <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="Tipo">
              <option value="">Todos los tipos</option>
              {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <Select value={String(days)} onChange={(e) => setDays(Number(e.target.value))} aria-label="Periodo">
              <option value="7">7 días</option>
              <option value="30">30 días</option>
              <option value="90">90 días</option>
            </Select>
          </>
        }
      />
      <Card>
        {data.error ? (
          <div className="p-4"><ErrorBox error={data.error} onRetry={data.reload} /></div>
        ) : !data.data ? (
          <div className="px-4"><Spinner /></div>
        ) : data.data.rows.length === 0 ? (
          <Empty>Todavía no hay datos en este periodo.</Empty>
        ) : (
          <Table head={['Anuncio', 'Impresiones', 'Clics', 'Contactos', 'Personas', 'CTR', '']}>
            {data.data.rows.map((r) => {
              const name = data.data!.names[`${r.entity_type}:${r.entity_id}`] ?? `(borrado) ${r.entity_id.slice(0, 8)}`;
              return (
                <tr key={`${r.entity_type}:${r.entity_id}`} className="hover:bg-stone-50">
                  <Td>
                    <div className="font-medium">{name}</div>
                    <Badge>{TYPES[r.entity_type] ?? r.entity_type}</Badge>
                  </Td>
                  <Td className="tabular-nums">{fmt(r.impressions)}</Td>
                  <Td className="tabular-nums">{fmt(r.clicks)}</Td>
                  <Td className="tabular-nums">{fmt(r.contacts)}</Td>
                  <Td className="tabular-nums">{fmt(r.unique_users)}</Td>
                  <Td className="tabular-nums">{r.ctr_percent != null ? `${r.ctr_percent} %` : '—'}</Td>
                  <Td className="text-right">
                    <Button size="sm" variant="ghost" onClick={() => report(r, name)}>Copiar reporte</Button>
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
    </>
  );
}

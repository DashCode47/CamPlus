import { Link } from 'react-router-dom';
import { supabase, unwrap } from '../lib/supabase';
import { formatDate } from '../lib/format';
import { Badge, Button, Card, Empty, ErrorBox, PageHeader, Spinner, Table, Td, useLoader } from '../components/ui';

type Entry = {
  id: number;
  admin_id: string | null;
  admin_name: string | null;
  admin_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
};

const ACTIONS: Record<string, string> = {
  BAN: 'Bloqueó',
  UNBAN: 'Desbloqueó',
  GRANT_ROLE: 'Dio rol',
  REVOKE_ROLE: 'Quitó rol',
  GRANT_PREMIUM: 'Dio premium',
  REVOKE_PREMIUM: 'Quitó premium',
  HIDE_ALL_CONTENT: 'Ocultó todo el contenido',
  APPROVE: 'Aprobó',
  UNAPPROVE: 'Ocultó',
  FEATURE: 'Destacó',
  UNFEATURE: 'Quitó destacado',
  CREATE: 'Creó',
  EDIT: 'Editó',
  DELETE: 'Borró',
  ENABLE: 'Encendió',
  DISABLE: 'Apagó',
  RETIRE: 'Retiró',
  RESTORE: 'Volvió a publicar',
  RENEW: 'Renovó',
  CANCEL: 'Canceló',
  KEEP: 'Mantuvo',
  HIDE: 'Ocultó por reportes',
  REMOVE: 'Eliminó',
};

const ENTITIES: Record<string, string> = {
  USER: 'usuario',
  EVENT: 'evento',
  ESTABLISHMENT: 'negocio',
  PROMOTION: 'promoción',
  BANNER: 'banner',
  JOB: 'empleo',
  PRODUCT: 'producto',
  PLAN: 'plan',
  TRIP: 'viaje',
  PLAN_MESSAGE: 'mensaje de plan',
  CONFESSION: 'confesión',
};

const DANGER = new Set(['BAN', 'DELETE', 'REMOVE', 'HIDE', 'HIDE_ALL_CONTENT', 'CANCEL']);

function describe(e: Entry) {
  const d = e.details ?? {};
  const name = (d.name ?? d.nombre ?? d.title ?? '') as string;
  const extra: string[] = [];
  if (d.role) extra.push(d.role === 'ADMIN' ? 'admin' : 'moderador');
  if (d.reason) extra.push(`motivo: ${d.reason}`);
  if (e.action === 'BAN') extra.push(d.days ? `${d.days} días` : 'indefinido');
  return [name, ...extra].filter(Boolean).join(' · ');
}

export default function AuditLog() {
  const log = useLoader(async () => unwrap(await supabase.rpc('admin_get_audit_log', { p_limit: 200 })) as Entry[]);

  return (
    <>
      <PageHeader
        title="Registro de acciones"
        subtitle="Todo lo que se hace desde este panel, con quién y cuándo."
        actions={<Button onClick={log.reload}>Actualizar</Button>}
      />
      <Card>
        {log.error ? (
          <div className="p-4"><ErrorBox error={log.error} onRetry={log.reload} /></div>
        ) : !log.data ? (
          <div className="px-4"><Spinner /></div>
        ) : log.data.length === 0 ? (
          <Empty>Sin acciones todavía.</Empty>
        ) : (
          <Table head={['Cuándo', 'Quién', 'Acción', 'Detalle']}>
            {log.data.map((e) => (
              <tr key={e.id}>
                <Td className="whitespace-nowrap text-stone-600">{formatDate(e.created_at)}</Td>
                <Td className="text-stone-700">{e.admin_name || e.admin_email || '—'}</Td>
                <Td className="whitespace-nowrap">
                  <Badge tone={DANGER.has(e.action) ? 'red' : 'gray'}>{ACTIONS[e.action] ?? e.action}</Badge>{' '}
                  <span className="text-stone-600">{ENTITIES[e.entity_type] ?? e.entity_type}</span>
                </Td>
                <Td className="text-stone-700">
                  {e.entity_type === 'USER' && e.entity_id ? (
                    <Link to={`/usuarios/${e.entity_id}`} className="hover:underline">
                      {describe(e) || 'Ver usuario'}
                    </Link>
                  ) : (
                    describe(e) || <span className="text-stone-400">{e.entity_id?.slice(0, 8)}</span>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}

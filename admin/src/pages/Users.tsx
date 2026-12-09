import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listUsers, displayName, unbanUser, type AdminUser, type UserFilter } from '../lib/users';
import { formatDate, timeAgo } from '../lib/format';
import BanDialog from '../components/BanDialog';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  PageHeader,
  SearchInput,
  Spinner,
  Table,
  Tabs,
  Td,
  useAction,
  useConfirm,
  useDebounced,
  useLoader,
} from '../components/ui';

const PAGE = 50;

export default function Users() {
  const [params, setParams] = useSearchParams();
  const filter = (params.get('filtro') as UserFilter) || 'ALL';
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const [page, setPage] = useState(0);
  const [banTarget, setBanTarget] = useState<AdminUser | null>(null);
  const confirm = useConfirm();
  const { run } = useAction();

  const users = useLoader(() => listUsers(q, filter, PAGE, page * PAGE), [q, filter, page]);
  const total = users.data?.[0]?.total_count ?? 0;

  const setFilter = (f: UserFilter) => {
    setPage(0);
    setParams(f === 'ALL' ? {} : { filtro: f });
  };

  const unban = async (u: AdminUser) => {
    if (!(await confirm({ title: `Desbloquear a ${displayName(u)}`, body: 'Podrá volver a entrar y publicar.' }))) return;
    if (await run(() => unbanUser(u.id), 'Usuario desbloqueado.')) users.reload();
  };

  return (
    <>
      <PageHeader
        title="Usuarios"
        subtitle={users.data ? `${total.toLocaleString('es-EC')} ${filter === 'ALL' ? 'en total' : 'en este filtro'}` : undefined}
        actions={<SearchInput value={search} onChange={(v) => { setSearch(v); setPage(0); }} placeholder="Nombre, correo o carrera" />}
      />
      <div className="mb-4">
        <Tabs
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'ALL', label: 'Todos' },
            { value: 'BANNED', label: 'Bloqueados' },
            { value: 'ADMINS', label: 'Admins' },
            { value: 'MODERATORS', label: 'Moderadores' },
            { value: 'PREMIUM', label: 'Premium' },
          ]}
        />
      </div>
      <Card>
        {users.error ? (
          <div className="p-4"><ErrorBox error={users.error} onRetry={users.reload} /></div>
        ) : !users.data ? (
          <div className="px-4"><Spinner /></div>
        ) : users.data.length === 0 ? (
          <Empty>No hay usuarios que coincidan.</Empty>
        ) : (
          <Table head={['Usuario', 'Carrera', 'Registro', 'Última vez', 'Estado', '']}>
            {users.data.map((u) => (
              <tr key={u.id} className="hover:bg-stone-50">
                <Td>
                  <Link to={`/usuarios/${u.id}`} className="flex items-center gap-3">
                    <Avatar src={u.avatar_url} name={displayName(u)} />
                    <div className="min-w-0">
                      <div className="truncate font-medium text-stone-900 hover:underline">{displayName(u)}</div>
                      <div className="truncate text-xs text-stone-500">{u.email}</div>
                    </div>
                  </Link>
                </Td>
                <Td className="text-stone-600">{u.career || '—'}</Td>
                <Td className="whitespace-nowrap text-stone-600">{formatDate(u.created_at, false)}</Td>
                <Td className="whitespace-nowrap text-stone-600">{timeAgo(u.last_sign_in_at)}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    {u.is_banned && <Badge tone="red">Bloqueado</Badge>}
                    {u.is_admin && <Badge tone="green">Admin</Badge>}
                    {u.is_moderator && <Badge tone="blue">Moderador</Badge>}
                    {u.is_premium && <Badge tone="gold">Premium</Badge>}
                  </div>
                </Td>
                <Td className="text-right">
                  {u.is_banned ? (
                    <Button size="sm" onClick={() => unban(u)}>Desbloquear</Button>
                  ) : (
                    !u.is_admin && (
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setBanTarget(u)}>
                        Bloquear
                      </Button>
                    )
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {total > PAGE && (
        <div className="mt-4 flex items-center justify-end gap-2 text-sm text-stone-600">
          <span>
            {page * PAGE + 1}–{Math.min((page + 1) * PAGE, total)} de {total}
          </span>
          <Button size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>← Anterior</Button>
          <Button size="sm" disabled={(page + 1) * PAGE >= total} onClick={() => setPage((p) => p + 1)}>Siguiente →</Button>
        </div>
      )}
      <BanDialog user={banTarget} onClose={() => setBanTarget(null)} onDone={users.reload} />
    </>
  );
}

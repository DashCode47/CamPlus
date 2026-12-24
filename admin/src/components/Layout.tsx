import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';

const NAV: { to: string; label: string; icon: string; adminOnly?: boolean; group?: string }[] = [
  { to: '/', label: 'Inicio', icon: '◧', adminOnly: true },
  { to: '/usuarios', label: 'Usuarios', icon: '👤', adminOnly: true, group: 'Comunidad' },
  { to: '/reportes', label: 'Reportes', icon: '🚩', adminOnly: true, group: 'Comunidad' },
  { to: '/confesiones', label: 'Confesiones', icon: '🛡', group: 'Comunidad' },
  { to: '/eventos', label: 'Eventos', icon: '📅', adminOnly: true, group: 'Contenido' },
  { to: '/calendario', label: 'Calendario académico', icon: '🎓', adminOnly: true, group: 'Contenido' },
  { to: '/planes', label: 'Planes', icon: '🤝', adminOnly: true, group: 'Contenido' },
  { to: '/marketplace', label: 'Marketplace', icon: '🛍', adminOnly: true, group: 'Contenido' },
  { to: '/negocios', label: 'Negocios', icon: '🏪', adminOnly: true, group: 'Ventas' },
  { to: '/banners', label: 'Banners', icon: '🖼', adminOnly: true, group: 'Ventas' },
  { to: '/empleos', label: 'Empleos', icon: '💼', adminOnly: true, group: 'Ventas' },
  { to: '/metricas', label: 'Métricas', icon: '📈', adminOnly: true, group: 'Ventas' },
  { to: '/registro', label: 'Registro de acciones', icon: '🧾', adminOnly: true, group: 'Sistema' },
];

export default function Layout() {
  const { role, session, signOut } = useAuth();
  const items = NAV.filter((n) => role === 'ADMIN' || !n.adminOnly);
  const groups = Array.from(new Set(items.map((i) => i.group ?? '')));

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-stone-200 bg-white">
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            C+
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">CamPlus</div>
            <div className="text-xs text-stone-500">
              {role === 'ADMIN' ? 'Administración' : 'Moderación'}
            </div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {groups.map((g) => (
            <div key={g} className="mb-3">
              {g && <div className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">{g}</div>}
              {items
                .filter((i) => (i.group ?? '') === g)
                .map((i) => (
                  <NavLink
                    key={i.to}
                    to={i.to}
                    end={i.to === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm ${
                        isActive ? 'bg-brand-50 font-medium text-brand-700' : 'text-stone-700 hover:bg-stone-100'
                      }`
                    }
                  >
                    <span className="w-5 text-center" aria-hidden>
                      {i.icon}
                    </span>
                    {i.label}
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-stone-200 px-4 py-3">
          <div className="truncate text-xs text-stone-500" title={session?.user.email}>
            {session?.user.email}
          </div>
          <button onClick={signOut} className="mt-1 text-sm font-medium text-stone-700 hover:text-stone-900">
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

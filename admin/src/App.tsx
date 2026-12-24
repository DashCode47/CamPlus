import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import UserDetail from './pages/UserDetail';
import Events from './pages/Events';
import AcademicCalendar from './pages/AcademicCalendar';
import Establishments from './pages/Establishments';
import Banners from './pages/Banners';
import Jobs from './pages/Jobs';
import Products from './pages/Products';
import Plans from './pages/Plans';
import Confessions from './pages/Confessions';
import Reports from './pages/Reports';
import Metrics from './pages/Metrics';
import AuditLog from './pages/AuditLog';

export default function App() {
  const { loading, session, role } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!session || !role) return <Login />;

  const isAdmin = role === 'ADMIN';

  return (
    <Routes>
      <Route element={<Layout />}>
        {isAdmin ? (
          <>
            <Route index element={<Dashboard />} />
            <Route path="usuarios" element={<Users />} />
            <Route path="usuarios/:id" element={<UserDetail />} />
            <Route path="eventos" element={<Events />} />
            <Route path="calendario" element={<AcademicCalendar />} />
            <Route path="negocios" element={<Establishments />} />
            <Route path="banners" element={<Banners />} />
            <Route path="empleos" element={<Jobs />} />
            <Route path="marketplace" element={<Products />} />
            <Route path="planes" element={<Plans />} />
            <Route path="confesiones" element={<Confessions />} />
            <Route path="reportes" element={<Reports />} />
            <Route path="metricas" element={<Metrics />} />
            <Route path="registro" element={<AuditLog />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : (
          <>
            <Route path="confesiones" element={<Confessions />} />
            <Route path="*" element={<Navigate to="/confesiones" replace />} />
          </>
        )}
      </Route>
    </Routes>
  );
}

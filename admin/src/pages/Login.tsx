import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { Button, Field, Input } from '../components/ui';

export default function Login() {
  const { session, role, roleError, signIn, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(await signIn(email.trim(), password));
    setBusy(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-50 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 font-bold text-white">C+</div>
          <div>
            <div className="font-semibold">CamPlus</div>
            <div className="text-sm text-stone-500">Panel de administración</div>
          </div>
        </div>

        {session && !role ? (
          <div className="space-y-4 text-sm">
            <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
              {roleError ?? (
                <>
                  La cuenta <b>{session.user.email}</b> no tiene acceso al panel. Pide a un administrador que te dé el
                  rol.
                </>
              )}
            </p>
            <Button className="w-full" onClick={signOut}>
              Usar otra cuenta
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <Field label="Correo">
              <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Contraseña">
              <Input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button variant="primary" className="w-full" disabled={busy}>
              {busy ? 'Entrando…' : 'Entrar'}
            </Button>
            <p className="text-center text-xs text-stone-500">Usa tu cuenta de CamPlus.</p>
          </form>
        )}
      </div>
    </div>
  );
}

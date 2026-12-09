import { useState } from 'react';
import { banUser, displayName, type AdminUser } from '../lib/users';
import { Button, Field, Modal, Select, Textarea, useAction } from './ui';

const DURATIONS = [
  { value: '1', label: '1 día' },
  { value: '7', label: '7 días' },
  { value: '30', label: '30 días' },
  { value: '', label: 'Indefinido' },
];

const QUICK_REASONS = ['Acoso a otros usuarios', 'Spam o estafas', 'Contenido sexual', 'Suplantación de identidad'];

export default function BanDialog({
  user,
  onClose,
  onDone,
}: {
  user: AdminUser | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [reason, setReason] = useState('');
  const [days, setDays] = useState('7');
  const { run, busy } = useAction();

  const submit = async () => {
    if (!user) return;
    let loginBlocked = true;
    const ok = await run(async () => {
      const r = await banUser(user.id, reason.trim(), days ? Number(days) : null);
      loginBlocked = r.login_blocked;
    }, `${displayName(user)} quedó bloqueado.`);
    if (ok) {
      if (!loginBlocked) {
        window.alert(
          'El bloqueo de contenido quedó activo, pero Supabase no permitió bloquear el inicio de sesión desde la base. ' +
            'La app igual lo sacará al abrirla.',
        );
      }
      setReason('');
      onDone();
      onClose();
    }
  };

  return (
    <Modal
      open={!!user}
      title={user ? `Bloquear a ${displayName(user)}` : ''}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="danger" disabled={busy || reason.trim().length < 3} onClick={submit}>
            {busy ? 'Bloqueando…' : 'Bloquear'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-stone-600">
          No podrá iniciar sesión ni publicar, unirse a planes, vender ni escribir en chats. Su contenido actual no se
          borra: revísalo en su ficha.
        </p>
        <Field label="Motivo" hint="Queda en el registro. Se le muestra al usuario en la app.">
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
        </Field>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              className="rounded-full border border-stone-300 px-2.5 py-1 text-xs text-stone-700 hover:bg-stone-50"
            >
              {r}
            </button>
          ))}
        </div>
        <Field label="Duración">
          <Select value={days} onChange={(e) => setDays(e.target.value)}>
            {DURATIONS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </Modal>
  );
}
